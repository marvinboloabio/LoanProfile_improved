/* Loan Profile page logic. Context path / borrower id come from <body data-*> so this file can stay static. */
(function ($) {
    var ds = document.body.dataset;
    var ctx = ds.contextPath || '';
    var borrowerId = ds.borrowerId || '';
    var demo = !borrowerId || borrowerId.indexOf('${') === 0;   // unresolved placeholder => opened as plain .html

    var money = function (n) {
        return isNaN(n) || n === null ? '—' : new Intl.NumberFormat('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
    };

    var DEMO = {
        rest: { borrowerId: 'B-0001', borrowerName: 'Juan Dela Cruz', paymentArrangement: 'Salary deduction every 15th and 30th.' },
        currentAccounts: [
            { account: 'Regular Loan', creditLimit: 100000, balanceAmount: 50000 },
            { account: 'Emergency Loan', creditLimit: 30000, balanceAmount: 12500.5 }
        ],
        deferredCredits: [{ account: 'Regular Loan', balanceAmount: 100000 }]
    };

    function load(path, done) {
        if (demo) return done(DEMO[path]);
        $.getJSON(ctx + '/a/loanProfile/' + encodeURIComponent(borrowerId) + '/' + path)
            .done(done)
            .fail(function () { done(null); });
    }

    function message(tbl, cols, text) {
        $(tbl).find('tbody').empty().append($('<tr>').append($('<td>', { colspan: cols, 'class': 'center muted', text: text })));
    }

    // Cells are built with .text() so server data can never inject markup.
    function render(tbl, rows, cells, actions) {
        var $body = $(tbl).find('tbody').empty();
        var cols = $(tbl).find('thead th').length;
        if (!rows) return message(tbl, cols, 'Unable to load data. Please refresh.');
        if (!rows.length) return message(tbl, cols, 'No records found.');
        $.each(rows, function (i, row) {
            var $tr = $('<tr>').append($('<td>', { text: i + 1 }));
            $.each(cells, function (_, c) {
                $tr.append($('<td>', { 'class': c.num ? 'num' : '', text: c.num ? money(row[c.key]) : row[c.key] }));
            });
            var $act = $('<td>', { 'class': 'center' });
            $.each(actions, function (_, a) {
                $act.append($('<button>', { type: 'button', 'class': 'btn btn-sm btn-dark row-btn', 'data-action': a, text: a }));
            });
            $body.append($tr.append($act));
        });
    }

    var loans = [];

    $(function () {
        load('rest', function (p) {
            if (!p) return;
            $('#txtBorrowerName').val(p.borrowerName);
            $('#txtBorrowerId').val(p.borrowerId);
            $('#txtPaymentArrangement').val($.trim(p.paymentArrangement || ''));
        });

        load('currentAccounts', function (rows) {
            loans = rows || [];
            render('#currentAccountsTbl', rows,
                [{ key: 'account' }, { key: 'creditLimit', num: true }, { key: 'balanceAmount', num: true }], ['Pay', 'Edit']);
            $('#selLoan').empty().append($.map(loans, function (l, i) { return $('<option>', { value: i, text: l.account + ' (limit ' + money(l.creditLimit) + ')' }); }));
        });

        load('deferredCredits', function (rows) {
            render('#deferredCreditsTbl', rows, [{ key: 'account' }, { key: 'balanceAmount', num: true }], ['Edit', 'Return']);
        });

        // One delegated handler covers rows added later.
        $(document).on('click', '.row-btn', function () {
            if ($(this).data('action') === 'Edit') $('#loanModal').modal('show');
            // TODO: wire 'Pay' and 'Return' to their endpoints.
        });

        $('#btnSaveCredit').on('click', function () {
            var $in = $('#txtNewCreditLimit'), v = parseFloat($in.val());
            if (isNaN(v) || v < 0) return $in.addClass('is-invalid');
            $in.removeClass('is-invalid');
            // TODO: confirm the real endpoint with the backend before enabling.
            // $.post(ctx + '/a/loanProfile/' + borrowerId + '/creditLimit', { loanIndex: $('#selLoan').val(), creditLimit: v });
            $('#creditModal').modal('hide');
        });

        $('#frmPaymentArrangement').on('submit', function (e) { e.preventDefault(); /* TODO: save arrangement */ });
    });
})(jQuery);
