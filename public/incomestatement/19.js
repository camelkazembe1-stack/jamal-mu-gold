'use strict';
(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};

  const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
  const money = value => Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  });
  const clean = value => String(value || '').replace(/\s*A\/C\s*$/i, '').trim().toUpperCase();
  const EPSILON = 0.000001;

  const groups = [
    { title:'A. REVENUE', side:'CR', items:[
      ['Sales',['SALES']], ['Sales Returns (Returns Inwards)',['SALES RETURN','SALES RETURNS','RETURNS INWARDS']]
    ]},
    { title:'B. COST OF GOODS SOLD (COGS)', side:'DR', items:[
      ['Opening Stock',['OPENING STOCK']], ['Purchases',['PURCHASES']],
      ['Purchase Returns (Returns Outwards)',['PURCHASE RETURNS','PURCHASES RETURNS','RETURNS OUTWARDS']],
      ['Carriage Inwards',['CARRIAGE INWARDS']], ['Freight Inwards',['FREIGHT INWARDS']],
      ['Import Duty / Customs Duty',['IMPORT DUTY','CUSTOMS DUTY']],
      ['Clearing & Forwarding Charges',['CLEARING AND FORWARDING','CLEARING & FORWARDING','FORWARDING CHARGES']],
      ['Royalties (production)',['PRODUCTION ROYALTIES','ROYALTIES']],
      ['Direct / Factory Wages',['DIRECT WAGES','FACTORY WAGES']], ['Closing Stock',['CLOSING STOCK']]
    ]},
    { title:'C. OTHER INCOME', side:'CR', items:[
      ['Discount Received',['DISCOUNT RECEIVED']], ['Commission Received',['COMMISSION RECEIVED']],
      ['Rent Received',['RENT RECEIVED']], ['Interest Received',['INTEREST RECEIVED']],
      ['Dividend Received',['DIVIDEND RECEIVED']], ['Service Income',['SERVICE INCOME']],
      ['Bad Debts Recovered',['BAD DEBTS RECOVERED']], ['Government Grants / Subsidies',['GOVERNMENT GRANTS','SUBSIDIES']],
      ['Profit on Sale of Investments',['PROFIT ON SALE OF INVESTMENTS']],
      ['Foreign Exchange Gain',['FOREIGN EXCHANGE GAIN']],
      ['Compensation / Insurance Claims',['COMPENSATION','INSURANCE CLAIMS']],
      ['Gain on Sale of Assets',['GAIN ON SALE OF ASSETS']], ['Other Income',['OTHER INCOME']]
    ]},
    { title:'D. OPERATING EXPENSES', side:'DR', items:[
      ['Salaries and Wages',['SALARIES','WAGES']], ['NSSF / Pension Contributions',['NSSF','PENSION CONTRIBUTIONS']],
      ['Skills Development Levy (SDL)',['SDL','SKILLS DEVELOPMENT LEVY']],
      ['Workers Compensation Fund (WCF)',['WCF','WORKERS COMPENSATION']],
      ['Staff Welfare and Training',['STAFF WELFARE','STAFF TRAINING']], ['Rent Expense',['RENT EXPENSE']],
      ['Local Rates / Service Levies',['LOCAL RATES','SERVICE LEVIES']], ['Electricity Expense',['ELECTRICITY']],
      ['Water Expense',['WATER']], ['Telephone and Internet',['TELEPHONE','INTERNET']],
      ['Postage and Courier',['POSTAGE','COURIER']], ['Stationery and Printing',['STATIONERY','PRINTING']],
      ['Repairs and Maintenance',['REPAIRS','MAINTENANCE']], ['Insurance',['INSURANCE EXPENSE']],
      ['Security Expenses',['SECURITY EXPENSE']], ['Cleaning Expenses',['CLEANING EXPENSE']],
      ['Transport and Travelling',['TRANSPORT','TRAVELLING']], ['Motor Vehicle Expenses',['MOTOR VEHICLE']],
      ['Fuel Expenses',['FUEL EXPENSE']], ['Advertising and Marketing',['ADVERTISING','MARKETING']],
      ['Sales Commissions',['SALES COMMISSION']], ['Packing / Delivery Materials',['PACKING MATERIALS','DELIVERY MATERIALS']],
      ['Carriage / Freight Outwards',['CARRIAGE OUTWARDS','FREIGHT OUTWARDS']], ['Discount Allowed',['DISCOUNT ALLOWED']],
      ['Bad Debts',['BAD DEBTS']], ['Provision for Doubtful Debts (increase)',['PROVISION FOR DOUBTFUL']],
      ['Depreciation',['DEPRECIATION']], ['Amortisation',['AMORTISATION']], ['Impairment Losses',['IMPAIRMENT']],
      ['Bank Charges',['BANK CHARGES']], ['Licences and Permits',['LICENCE','LICENSE','PERMIT']],
      ['Legal and Professional Fees',['LEGAL FEES','PROFESSIONAL FEES']], ['Subscriptions',['SUBSCRIPTIONS']],
      ['Entertainment',['ENTERTAINMENT']], ['Donations',['DONATIONS']], ['Other Operating Expenses',['OTHER OPERATING EXPENSES']]
    ]},
    { title:'E. FINANCE COSTS', side:'DR', items:[
      ['Loan Interest',['LOAN INTEREST','INTEREST ON LOAN']], ['Interest on Bank Overdraft',['OVERDRAFT INTEREST']],
      ['Loan Arrangement / Processing Fees',['LOAN ARRANGEMENT','LOAN PROCESSING FEES']],
      ['Other Finance Costs',['OTHER FINANCE COSTS']]
    ]},
    { title:'F. OTHER EXPENSES', side:'DR', items:[
      ['Loss on Sale of Assets',['LOSS ON SALE OF ASSETS']], ['Loss on Sale of Investments',['LOSS ON SALE OF INVESTMENTS']],
      ['Foreign Exchange Loss',['FOREIGN EXCHANGE LOSS']], ['Abnormal Losses (Fire / Theft)',['ABNORMAL LOSS','FIRE LOSS','THEFT LOSS']],
      ['Fines and Penalties',['FINES','PENALTIES']], ['Other Non-operating Expenses',['OTHER NON-OPERATING EXPENSES']]
    ]}
  ];

  function itemSide(groupIndex, label) {
    if (groupIndex === 0 && label.startsWith('Sales Returns')) return 'DR';
    if (groupIndex === 1 && (label.startsWith('Purchase Returns') || label === 'Closing Stock')) return 'CR';
    return groups[groupIndex].side;
  }

  function getAccountValue(balances, aliases, normalSide) {
    let total = 0;
    const used = new Set();
    for (const [account, balance] of balances) {
      const name = clean(account);
      if (used.has(name)) continue;
      if (aliases.some(alias => name === alias || name.startsWith(alias + ' ') || name.startsWith(alias + ' A/C'))) {
        used.add(name);
        total += normalSide === 'CR' ? balance.cr - balance.dr : balance.dr - balance.cr;
      }
    }
    return total;
  }

  window.JAMAL_PAGES.incomeStatement = {
    render(main) {
      main.innerHTML = `
        <section class="income-statement-page" aria-label="Income Statement">
          <p class="income-status" data-income-status role="status" aria-live="polite">Income Statement</p>
          <div class="income-wrap">
            <table class="income-table">
              <thead><tr><th>ADD / LESS</th><th>PARTICULARS</th><th></th><th></th><th>AMOUNT (TZS)</th></tr></thead>
              <tbody data-income-body><tr><td colspan="5">No balances available.</td></tr></tbody>
            </table>
          </div>
        </section>`;
      const status = main.querySelector('[data-income-status]');
      const body = main.querySelector('[data-income-body]');

      // The page shell is visible immediately; transaction data is retrieved in the background.
      Promise.resolve().then(async () => {
        if (!window.JAMAL || typeof window.JAMAL.getBusinessTransactions !== 'function') {
          throw new Error('Transaction service is not ready.');
        }
        if (!window.JAMAL_ACCOUNTING || typeof window.JAMAL_ACCOUNTING.postings !== 'function') {
          throw new Error('Ledger posting rules are not available.');
        }
        const records = await window.JAMAL.getBusinessTransactions();
        if (!main.isConnected) return;

        const balances = new Map();
        (Array.isArray(records) ? records : []).forEach((record, index) => {
          window.JAMAL_ACCOUNTING.postings(record, String(index + 1)).forEach(posting => {
            const account = String(posting.account || '').trim();
            if (!account) return;
            const balance = balances.get(account) || {dr:0, cr:0};
            if (posting.side === 'DR') balance.dr += Number(posting.amount) || 0;
            if (posting.side === 'CR') balance.cr += Number(posting.amount) || 0;
            balances.set(account, balance);
          });
        });

        const values = new Map();
        groups.forEach(group => group.items.forEach(([label, aliases]) => {
          values.set(label, getAccountValue(balances, aliases, itemSide(groups.indexOf(group), label)));
        }));
        const value = label => values.get(label) || 0;
        const sumGroup = groupIndex => groups[groupIndex].items.reduce((sum, item) => sum + value(item[0]), 0);
        const netSales = value('Sales') - value('Sales Returns (Returns Inwards)');
        const netPurchases = value('Purchases') - value('Purchase Returns (Returns Outwards)');
        const inwardCosts = ['Carriage Inwards','Freight Inwards','Import Duty / Customs Duty',
          'Clearing & Forwarding Charges','Royalties (production)','Direct / Factory Wages']
          .reduce((sum, label) => sum + value(label), 0);
        const goodsAvailable = value('Opening Stock') + netPurchases + inwardCosts;
        const costOfGoodsSold = goodsAvailable - value('Closing Stock');
        const grossProfit = netSales - costOfGoodsSold;
        const otherIncome = sumGroup(2);
        const operatingExpenses = sumGroup(3);
        const financeCosts = sumGroup(4);
        const otherExpenses = sumGroup(5);
        const totalIncome = grossProfit + otherIncome;
        const profitBeforeTax = totalIncome - operatingExpenses - financeCosts - otherExpenses;
        const tax = getAccountValue(balances, ['INCOME TAX EXPENSE','TAX EXPENSE'], 'DR');
        const netProfit = profitBeforeTax - tax;
        const retainedBroughtForward = getAccountValue(balances, ['RETAINED PROFIT BROUGHT FORWARD','RETAINED EARNINGS BROUGHT FORWARD'], 'CR');
        const priorCredit = getAccountValue(balances, ['PRIOR PERIOD ADJUSTMENTS CREDIT'], 'CR');
        const preferenceDividends = getAccountValue(balances, ['PREFERENCE DIVIDENDS'], 'DR');
        const ordinaryDividends = getAccountValue(balances, ['ORDINARY DIVIDENDS'], 'DR');
        const reserveTransfers = getAccountValue(balances, ['TRANSFERS TO RESERVES','RESERVE TRANSFERS'], 'DR');
        const priorDebit = getAccountValue(balances, ['PRIOR PERIOD ADJUSTMENTS DEBIT'], 'DR');
        const retainedCarriedForward = retainedBroughtForward + netProfit + priorCredit -
          preferenceDividends - ordinaryDividends - reserveTransfers - priorDebit;

        const rows = [];
        const nonZero = amount => Math.abs(Number(amount) || 0) > EPSILON;
        const addRow = (addLess, label, debit = 0, credit = 0, amount = 0, emphasis = '') => {
          if (![debit, credit, amount].some(nonZero)) return;
          rows.push(`<tr class="${emphasis}">
            <td>${escapeHtml(addLess)}</td><td>${escapeHtml(label)}</td>
            <td class="num">${nonZero(debit) ? money(debit) : ''}</td>
            <td class="num">${nonZero(credit) ? money(credit) : ''}</td>
            <td class="num">${nonZero(amount) ? money(amount) : ''}</td>
          </tr>`);
        };
        const addHeading = (title, content) => {
          if (!content.length) return;
          rows.push(`<tr class="section"><td></td><td colspan="4">${escapeHtml(title)}</td></tr>`);
          rows.push(...content);
        };
        const detailRows = (groupIndex, addLessForItem) => groups[groupIndex].items
          .map(([label]) => {
            const amount = value(label);
            if (!nonZero(amount)) return '';
            const isDebit = itemSide(groupIndex, label) === 'DR';
            return `<tr><td>${escapeHtml(addLessForItem ? addLessForItem(label) : '')}</td>
              <td>${escapeHtml(label)}</td><td class="num">${isDebit ? money(amount) : ''}</td>
              <td class="num">${isDebit ? '' : money(amount)}</td><td></td></tr>`;
          }).filter(Boolean);

        addHeading(groups[0].title, [
          ...detailRows(0, label => label.startsWith('Sales Returns') ? 'Less' : ''),
          nonZero(netSales) ? `<tr class="total"><td></td><td>NET SALES</td><td></td><td></td><td class="num">${money(netSales)}</td></tr>` : ''
        ].filter(Boolean));

        const cogsRows = detailRows(1, label => {
          if (label === 'Purchases') return 'Add';
          if (label.startsWith('Purchase Returns') || label === 'Closing Stock') return 'Less';
          return label === 'Opening Stock' ? '' : 'Add';
        });
        if (nonZero(netPurchases)) cogsRows.push(`<tr class="total"><td></td><td>NET PURCHASES</td><td></td><td></td><td class="num">${money(netPurchases)}</td></tr>`);
        if (nonZero(goodsAvailable)) cogsRows.push(`<tr class="total"><td></td><td>GOODS AVAILABLE FOR SALE</td><td></td><td></td><td class="num">${money(goodsAvailable)}</td></tr>`);
        if (nonZero(costOfGoodsSold)) cogsRows.push(`<tr class="total"><td></td><td>COST OF GOODS SOLD</td><td></td><td></td><td class="num">${money(costOfGoodsSold)}</td></tr>`);
        if (nonZero(grossProfit)) cogsRows.push(`<tr class="grand"><td></td><td>${grossProfit >= 0 ? 'GROSS PROFIT' : 'GROSS LOSS'}</td><td></td><td></td><td class="num">${money(Math.abs(grossProfit))}</td></tr>`);
        addHeading(groups[1].title, cogsRows);

        const otherRows = detailRows(2);
        if (nonZero(otherIncome)) otherRows.push(`<tr class="total"><td></td><td>TOTAL OTHER INCOME</td><td></td><td></td><td class="num">${money(otherIncome)}</td></tr>`);
        if (nonZero(totalIncome)) otherRows.push(`<tr class="grand"><td></td><td>TOTAL INCOME</td><td></td><td></td><td class="num">${money(totalIncome)}</td></tr>`);
        addHeading(groups[2].title, otherRows);

        [[3,operatingExpenses],[4,financeCosts],[5,otherExpenses]].forEach(([index,total]) => {
          const detail = detailRows(index);
          if (nonZero(total)) detail.push(`<tr class="total"><td></td><td>TOTAL ${escapeHtml(groups[index].title.replace(/^[A-F]\\. /,''))}</td><td></td><td></td><td class="num">${money(total)}</td></tr>`);
          addHeading(groups[index].title, detail);
        });

        if (nonZero(profitBeforeTax)) rows.push(`<tr class="grand"><td></td><td>${profitBeforeTax >= 0 ? 'PROFIT BEFORE TAX' : 'LOSS BEFORE TAX'}</td><td></td><td></td><td class="num">${money(Math.abs(profitBeforeTax))}</td></tr>`);
        if (nonZero(tax)) addRow('Less','Income Tax Expense',tax);
        if (nonZero(netProfit)) rows.push(`<tr class="grand"><td></td><td>${netProfit >= 0 ? 'NET PROFIT AFTER TAX' : 'NET LOSS AFTER TAX'}</td><td></td><td></td><td class="num">${money(Math.abs(netProfit))}</td></tr>`);

        const retainedRows = [];
        const retainedRow = (label, amount, action = '') => {
          if (nonZero(amount)) retainedRows.push(`<tr><td>${escapeHtml(action)}</td><td>${escapeHtml(label)}</td><td></td><td></td><td class="num">${money(amount)}</td></tr>`);
        };
        retainedRow('Retained Profit Brought Forward', retainedBroughtForward);
        retainedRow(netProfit >= 0 ? 'Net Profit for the Year' : 'Net Loss for the Year', Math.abs(netProfit), netProfit >= 0 ? 'Add' : 'Less');
        retainedRow('Prior Period Adjustments (Credit)', priorCredit, 'Add');
        retainedRow('Preference Dividends', preferenceDividends, 'Less');
        retainedRow('Ordinary Dividends', ordinaryDividends, 'Less');
        retainedRow('Transfers to Reserves', reserveTransfers, 'Less');
        retainedRow('Prior Period Adjustments (Debit)', priorDebit, 'Less');
        if (nonZero(retainedCarriedForward)) retainedRows.push(`<tr class="grand"><td></td><td>${retainedCarriedForward >= 0 ? 'RETAINED PROFIT CARRIED FORWARD' : 'RETAINED LOSS CARRIED FORWARD'}</td><td></td><td></td><td class="num">${money(Math.abs(retainedCarriedForward))}</td></tr>`);
        addHeading('G. RETAINED PROFIT', retainedRows);

        body.innerHTML = rows.length ? rows.join('') :
          '<tr><td colspan="5" class="income-empty">No non-zero Income Statement balances were found.</td></tr>';
        status.textContent = rows.length
          ? records.length + ' transaction(s) processed. Zero-value rows are hidden.'
          : 'No non-zero balances to display.';
      }).catch(error => {
        if (!main.isConnected) return;
        status.textContent = error.message || 'Could not load Income Statement.';
        body.innerHTML = '<tr><td colspan="5" class="income-empty">Income Statement data could not be retrieved.</td></tr>';
      });
    }
  };
})();
