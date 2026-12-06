'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.transactions = {
    render(main, navigate) {
      main.innerHTML = `
        <section class="jamal-page transaction-page" aria-label="Transactions">
          <section class="transaction-groups" aria-label="Transaction categories">
            <section class="transaction-group" aria-labelledby="transaction-in-title">
              <h2 id="transaction-in-title">IN</h2>
              <div class="transaction-group__buttons">
                                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="CAPITAL INTRODUCED" type="button"><span>🏦 Capital Introduced</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="SALES" type="button"><span>💰 Sales</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="PURCHASE RETURN" type="button"><span>↩️ Purchase Return</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="COMMISSION RECEIVED" type="button"><span>💵 Commission Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="DISCOUNT RECEIVED" type="button"><span>🎁 Discount Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="RENT RECEIVED" type="button"><span>🏠 Rent Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="INTEREST RECEIVED" type="button"><span>📈 Interest Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="LOAN RECEIVED" type="button"><span>🤝 Loan Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="DEBTORS RECOVER" type="button"><span>💳 Debtors Recover</span></button>
              
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="DELIVERY FEES RECEIVED" type="button"><span>🚚 Delivery Fees Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="TRANSPORT CHARGES RECEIVED" type="button"><span>🚕 Transport Charges Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="SERVICE CHARGES RECEIVED" type="button"><span>🛠️ Service Charges Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="REBATES RECEIVED" type="button"><span>🎉 Rebates Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="REFUNDS RECEIVED" type="button"><span>↩️ Refunds Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="SCRAP SALES" type="button"><span>♻️ Scrap Sales</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="PACKAGING CHARGES RECEIVED" type="button"><span>📦 Packaging Charges Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="REPAIR SERVICES INCOME" type="button"><span>🔧 Repair Services Income</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="EQUIPMENT HIRE INCOME" type="button"><span>🧰 Equipment Hire Income</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="PENALTIES RECEIVED" type="button"><span>⚠️ Penalties Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="OTHER INCOME" type="button"><span>✨ Other Income</span></button>
</div>
            </section>
            <section class="transaction-group" aria-labelledby="transaction-out-title">
              <h2 id="transaction-out-title">OUT</h2>
              <div class="transaction-group__buttons">
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="PURCHASES" type="button"><span>🛒 Purchases</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="SALES RETURN" type="button"><span>↩️ Sales Return</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="SALARIES" type="button"><span>👔 Salaries</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="WAGES" type="button"><span>👷 Wages</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="ELECTRICITY" type="button"><span>💡 Electricity</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="WATER" type="button"><span>💧 Water</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="STATIONERY" type="button"><span>📝 Stationery</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="RENT" type="button"><span>🏠 Rent</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="TRANSPORT" type="button"><span>🚕 Transport</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="FUEL" type="button"><span>⛽ Fuel</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="TELEPHONE" type="button"><span>📞 Telephone</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="INTERNET" type="button"><span>🌐 Internet</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="CLEANING" type="button"><span>🧹 Cleaning</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="REPAIRS" type="button"><span>🔧 Repairs</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="MAINTENANCE" type="button"><span>🛠️ Maintenance</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="SECURITY" type="button"><span>🛡️ Security</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="ADVERTISING" type="button"><span>📢 Advertising</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="BANK CHARGES" type="button"><span>🏦 Bank Charges</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="POSTAGE" type="button"><span>📮 Postage</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="PRINTING" type="button"><span>🖨️ Printing</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="OFFICE SUPPLIES" type="button"><span>📎 Office Supplies</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="PACKAGING MATERIALS" type="button"><span>📦 Packaging Materials</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="INSURANCE" type="button"><span>🛡️ Insurance</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="LICENCES AND PERMITS" type="button"><span>📄 Licences and Permits</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="TAXES" type="button"><span>🧾 Taxes</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="GOVERNMENT PAYMENTS" type="button"><span>🏛️ Government Payments</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="MEALS" type="button"><span>🍽️ Meals</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="ACCOMMODATION" type="button"><span>🛏️ Accommodation</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="MEDICAL" type="button"><span>🩺 Medical</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="TRAINING" type="button"><span>🎓 Training</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="STAFF WELFARE" type="button"><span>🤝 Staff Welfare</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="COMMISSION PAID" type="button"><span>💸 Commission Paid</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="INTEREST PAID" type="button"><span>📉 Interest Paid</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="DISCOUNTS ALLOWED" type="button"><span>🏷️ Discounts Allowed</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="DELIVERY" type="button"><span>🚚 Delivery</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="EQUIPMENT" type="button"><span>🖥️ Equipment</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="FURNITURE" type="button"><span>🪑 Furniture</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="TOOLS" type="button"><span>🧰 Tools</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="DONATIONS" type="button"><span>❤️ Donations</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="SUBSCRIPTIONS" type="button"><span>🔔 Subscriptions</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="LEGAL FEES" type="button"><span>⚖️ Legal Fees</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="PROFESSIONAL FEES" type="button"><span>👨‍💼 Professional Fees</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="TRAVEL" type="button"><span>✈️ Travel</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="REGISTRATION FEES" type="button"><span>📋 Registration Fees</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="SECURITY SERVICES" type="button"><span>🚨 Security Services</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="WASTE DISPOSAL" type="button"><span>🗑️ Waste Disposal</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="WATER DELIVERY" type="button"><span>🚰 Water Delivery</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="INTERNET BUNDLES" type="button"><span>📶 Internet Bundles</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="VEHICLE MAINTENANCE" type="button"><span>🚗 Vehicle Maintenance</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="RENT DEPOSIT" type="button"><span>🔑 Rent Deposit</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="MISCELLANEOUS" type="button"><span>📌 Miscellaneous</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="CREDITORS RECOVER" type="button"><span>💳 Creditors Recover</span></button>
              </div>
            </section>
            <section class="transaction-group" aria-labelledby="transaction-contra-title">
              <h2 id="transaction-contra-title">CONTRA</h2>
              <div class="transaction-group__buttons">
                <button class="jamal-action-card" data-transaction-group="CONTRA" data-transaction-category="DEPOSIT" type="button"><span>🏦 Deposit</span></button>
                <button class="jamal-action-card" data-transaction-group="CONTRA" data-transaction-category="WITHDRAWAL" type="button"><span>💸 Withdraw</span></button>
              </div>
            </section>
          </section>
          <section class="transaction-workflow" hidden aria-live="polite">
            <h2 class="transaction-step-title"></h2>
            <p class="transaction-feedback" role="status" aria-live="polite"></p>
            <section class="transaction-debtor-picker" data-debtor-picker hidden>
              <p class="transaction-instruction" data-debtor-status>Choose an account to continue.</p>
              <label class="transaction-debtor-search-label">
                <input data-debtor-search type="search" autocomplete="off" placeholder="Search debtor or creditor..." aria-label="Search debtors or creditors">
              </label>
              <div class="transaction-debtor-list" data-debtor-list></div>
              <p class="transaction-instruction" data-debtor-balance hidden></p>
            </section>
            <form class="transaction-step-content transaction-all-fields" data-transaction-form>
              <label>Amount
                <input name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" required placeholder="Enter amount">
              </label>
              <label data-repayment-section hidden>Total amount to repay (saved for future loan management)
                <input name="repaymentAmount" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Enter total repayment amount">
              </label>
              <label>Description (optional)
                <input name="description" type="text" maxlength="160" placeholder="Enter transaction details">
              </label>
              <fieldset class="transaction-fieldset" data-payment-section>
                <legend>Payment method</legend>
                <div class="transaction-methods">
                  <button type="button" class="transaction-choice" data-method="CASH" aria-pressed="false"><span>💵 Cash</span></button>
                  <button type="button" class="transaction-choice" data-method="CREDIT" aria-pressed="false"><span>🧾 Credit</span></button>
                  <button type="button" class="transaction-choice" data-method="BANK" aria-pressed="false"><span>🏦 Bank</span></button>
                </div>
              </fieldset>
              <label data-name-section hidden>Name
                <input name="counterparty" type="text" maxlength="120" autocomplete="name" placeholder="Enter person or business name">
              </label>
              <fieldset class="transaction-fieldset" data-charges-section hidden>
                <legend>Are there bank charges?</legend>
                <div class="transaction-methods transaction-charge-methods">
                  <button type="button" class="transaction-choice" data-charges="NO" aria-pressed="false"><span>✅ Without charges</span></button>
                  <button type="button" class="transaction-choice" data-charges="YES" aria-pressed="false"><span>➕ With charges</span></button>
                </div>
              </fieldset>
              <label data-charge-amount-section hidden>Charges amount
                <input name="charges" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Enter charges">
              </label>
              <button class="transaction-submit" type="submit">Save transaction</button>
            </form>
            <section data-loan-prompt hidden style="margin-top:18px;padding:18px;border:1px solid #f59e0b;border-radius:12px;background:#fffbeb;">
              <h3 style="margin:0 0 8px;">Insufficient balance</h3>
              <p data-loan-warning role="status" style="margin:0 0 14px;color:#92400e;font-weight:700;"></p>
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <button type="button" data-loan-open style="min-height:44px;padding:10px 18px;border:0;border-radius:9px;background:#15803d;color:#fff;font:inherit;font-weight:750;cursor:pointer;">Take a Loan</button>
                <button type="button" data-loan-cancel style="min-height:44px;padding:10px 18px;border:0;border-radius:9px;background:#64748b;color:#fff;font:inherit;font-weight:750;cursor:pointer;">Cancel</button>
              </div>
            </section>
            <form data-loan-form hidden style="margin-top:16px;padding:18px;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc;">
              <h3 style="grid-column:1/-1;margin:0;">Loan details</h3>
              <label style="display:grid;gap:6px;font-weight:650;">Loan amount
                <input name="loanAmount" type="number" readonly required style="min-height:44px;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;">
              </label>
              <label style="display:grid;gap:6px;font-weight:650;">Lender name
                <input name="loanLender" type="text" maxlength="120" required placeholder="Enter lender name" style="min-height:44px;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;">
              </label>
              <label style="display:grid;gap:6px;font-weight:650;">Total amount to repay
                <input name="loanRepayment" type="number" min="0.01" step="0.01" required placeholder="Enter total repayment amount" style="min-height:44px;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;">
              </label>
              <p style="align-self:end;margin:0;">Payment method: <strong data-loan-method></strong></p>
              <div style="grid-column:1/-1;display:flex;gap:10px;flex-wrap:wrap;">
                <button type="submit" style="flex:1;min-height:46px;border:0;border-radius:9px;background:#15803d;color:#fff;font:inherit;font-weight:750;cursor:pointer;">Save loan and transaction</button>
                <button type="button" data-loan-cancel style="flex:1;min-height:46px;border:0;border-radius:9px;background:#64748b;color:#fff;font:inherit;font-weight:750;cursor:pointer;">Cancel</button>
              </div>
            </form>
          </section>
        </section>`;

      const groups = main.querySelector('.transaction-groups');
      const workflow = main.querySelector('.transaction-workflow');
      const title = main.querySelector('.transaction-step-title');
      const form = main.querySelector('[data-transaction-form]');
      const feedback = main.querySelector('.transaction-feedback');
      const loanPrompt = main.querySelector('[data-loan-prompt]');
      const loanOpen = main.querySelector('[data-loan-open]');
      const loanForm = main.querySelector('[data-loan-form]');
      const loanWarning = main.querySelector('[data-loan-warning]');
      const loanMethodLabel = main.querySelector('[data-loan-method]');
      const loanCancelButtons = main.querySelectorAll('[data-loan-cancel]');
      let pendingLoanRecords = null;
      let pendingLoanAmount = 0;
      let pendingLoanMethod = '';
      const paymentSection = main.querySelector('[data-payment-section]');
      const nameSection = main.querySelector('[data-name-section]');
      const chargesSection = main.querySelector('[data-charges-section]');
      const chargeAmountSection = main.querySelector('[data-charge-amount-section]');
      const repaymentSection = main.querySelector('[data-repayment-section]');
      const debtorPicker = main.querySelector('[data-debtor-picker]');
      const debtorStatus = main.querySelector('[data-debtor-status]');
      const debtorList = main.querySelector('[data-debtor-list]');
      const debtorBalance = main.querySelector('[data-debtor-balance]');
      let selectedDebtor = null;
      let selectedDebtorBalance = 0;
      let group = '';
      let category = '';
      let method = '';
      let chargesChoice = '';
      let pendingRecords = null;

      // If the user signs in from the save prompt, finish the save they requested.
      window.addEventListener('jamal:auth-state', (event) => {
        if (event.detail && event.detail.user && pendingRecords) {
          const records = pendingRecords;
          pendingRecords = null;
          saveRecords(records);
        }
      });

      function setPressed(selector, attribute, value) {
        form.querySelectorAll(selector).forEach((button) => {
          button.setAttribute('aria-pressed', String(button.getAttribute(attribute) === value));
        });
      }

      function updateConditionalFields() {
        const isLoan = group === 'IN' && category === 'LOAN RECEIVED';
        const isDebtorRecovery = group === 'IN' && category === 'DEBTORS RECOVER';
        const isCreditorsRecovery = group === 'OUT' && category === 'CREDITORS RECOVER';
        const needsName = isLoan || (!isDebtorRecovery && (method === 'CREDIT' || method === 'BANK'));
        nameSection.hidden = !needsName;
        form.elements.counterparty.required = needsName;
        repaymentSection.hidden = !isLoan;
        form.elements.repaymentAmount.required = isLoan;
        form.querySelector('[data-method="CREDIT"]').hidden = isLoan || isDebtorRecovery || isCreditorsRecovery;
        const needsChargesChoice = group === 'OUT' && method === 'BANK';
        chargesSection.hidden = !needsChargesChoice;
        const needsChargeAmount = needsChargesChoice && chargesChoice === 'YES';
        chargeAmountSection.hidden = !needsChargeAmount;
        form.elements.charges.required = needsChargeAmount;
      }

      form.querySelectorAll('[data-method]').forEach((button) => {
        button.addEventListener('click', () => {
          method = button.dataset.method;
          setPressed('[data-method]', 'data-method', method);
          updateConditionalFields();
        });
      });

      form.querySelectorAll('[data-charges]').forEach((button) => {
        button.addEventListener('click', () => {
          chargesChoice = button.dataset.charges;
          setPressed('[data-charges]', 'data-charges', chargesChoice);
          updateConditionalFields();
        });
      });

      main.querySelectorAll('[data-transaction-group][data-transaction-category]').forEach((button) => {
        button.addEventListener('click', () => {
          group = button.dataset.transactionGroup;
          category = button.dataset.transactionCategory;
          method = '';
          chargesChoice = '';
          selectedDebtor = null;
          selectedDebtorBalance = 0;
          const isRecovery = (group === 'IN' && category === 'DEBTORS RECOVER') || (group === 'OUT' && category === 'CREDITORS RECOVER');
          debtorPicker.hidden = !isRecovery;
          debtorList.innerHTML = '';
          debtorBalance.hidden = true;
          form.reset();
          form.querySelectorAll('[aria-pressed="true"]').forEach((item) => item.setAttribute('aria-pressed', 'false'));
          title.textContent = group + ' — ' + category;
          paymentSection.hidden = !(group === 'IN' || group === 'OUT');
          updateConditionalFields();
          feedback.textContent = '';
          pendingLoanRecords = null;
          pendingLoanAmount = 0;
          pendingLoanMethod = '';
          loanPrompt.hidden = true;
          loanForm.hidden = true;
          workflow.hidden = false;
          groups.hidden = true;
          if (isRecovery) {
            form.hidden = true;
            if (group === 'IN') loadDebtors();
            else loadCreditors();
          } else {
            form.hidden = false;
            form.elements.amount.focus();
          }
        });
      });

      // Keep a compact, per-user browser cache of outstanding debtors and creditors.
      // Firebase remains authoritative and refreshes the cache in the background.
      let businessTransactionsPromise = null;
      let businessTransactionsCache = null;
      let activeRecoveryType = null;
      const recoveryCachePrefix = 'jamal:recovery-accounts:v2:';

      async function getRecoveryCacheKey() {
        if (!window.JAMAL || !window.JAMAL.currentUser) return null;
        const user = await window.JAMAL.currentUser;
        return user && user.uid ? recoveryCachePrefix + user.uid : null;
      }

      function readRecoveryAccountsCache(cacheKey, accountType) {
        if (!cacheKey) return null;
        try {
          const saved = JSON.parse(window.localStorage.getItem(cacheKey) || 'null');
          const list = saved && saved[accountType === 'debtor' ? 'debtors' : 'creditors'];
          return Array.isArray(list) ? list : null;
        } catch (_error) {
          return null;
        }
      }

      function writeRecoveryAccountsCache(records, cacheKey) {
        if (!cacheKey) return;
        try {
          window.localStorage.setItem(cacheKey, JSON.stringify({
            version: 1,
            updatedAt: Date.now(),
            debtors: buildOutstandingAccounts(records, 'debtor'),
            creditors: buildOutstandingAccounts(records, 'creditor')
          }));
        } catch (error) {
          console.warn('JAMAL could not save the recovery-account browser cache:', error);
        }
      }

      function getBusinessTransactionsOnce() {
        if (businessTransactionsCache) return Promise.resolve(businessTransactionsCache);
        if (!businessTransactionsPromise) {
          businessTransactionsPromise = Promise.resolve().then(async () => {
            if (!window.JAMAL || !window.JAMAL.getBusinessTransactions) {
              throw new Error('Business transaction records are not available.');
            }
            const records = await window.JAMAL.getBusinessTransactions();
            businessTransactionsCache = Array.isArray(records) ? records : [];
            const cacheKey = await getRecoveryCacheKey();
            writeRecoveryAccountsCache(businessTransactionsCache, cacheKey);
            return businessTransactionsCache;
          }).catch((error) => {
            businessTransactionsPromise = null;
            throw error;
          });
        }
        return businessTransactionsPromise;
      }

      function buildOutstandingAccounts(records, accountType) {
        const balances = new Map();
        const isDebtor = accountType === 'debtor';

        records.forEach((record) => {
          const groupName = String(record.group || '').trim().toUpperCase();
          const categoryName = String(record.category || '').trim().toUpperCase();
          const methodName = String(record.method || record.paymentMethod || '').trim().toUpperCase();
          const name = String(
            record.counterpartyName || record.name || record.counterparty ||
            record.supplierName || record.creditorName || record.customerName ||
            record.lenderName || record.borrowerName || ''
          ).trim();
          if (!name) return;

          const amount = Number(record.amount);
          if (!Number.isFinite(amount) || amount <= 0) return;

          // Any IN transaction recorded on CREDIT creates money owed to JAMAL.
          // Any OUT transaction recorded on CREDIT creates money JAMAL owes.
          // A received loan is also a payable, even though it is recorded as cash/bank IN.
          const isLoanReceived = groupName === 'IN' && categoryName === 'LOAN RECEIVED';
          const isLoanGiven = groupName === 'OUT' &&
            ['LOAN GIVEN', 'LOAN ADVANCED', 'LOAN ISSUED'].includes(categoryName);
          const isCreditOpening = isDebtor
            ? (groupName === 'IN' && methodName === 'CREDIT' && !isLoanReceived) || isLoanGiven
            : (groupName === 'OUT' && methodName === 'CREDIT') || isLoanReceived;

          const isRecovery = isDebtor
            ? groupName === 'IN' && ['DEBTORS RECOVER', 'DEBTOR RECOVERY'].includes(categoryName)
            : groupName === 'OUT' && ['CREDITORS RECOVER', 'CREDITOR RECOVERY', 'LOAN REPAYMENT', 'LOAN REPAYMENTS'].includes(categoryName);

          if (!isCreditOpening && !isRecovery) return;

          // For received loans, the entered repayment amount is the actual liability
          // that must be settled; older loan records without it fall back to principal.
          const openingAmount = isLoanReceived && Number(record.repaymentAmount) > 0
            ? Number(record.repaymentAmount)
            : isLoanGiven && Number(record.repaymentAmount) > 0
              ? Number(record.repaymentAmount)
              : amount;
          const itemKey = name.toLocaleLowerCase();
          const item = balances.get(itemKey) || { name, owed: 0 };
          item.owed += isCreditOpening ? openingAmount : -amount;
          balances.set(itemKey, item);
        });

        return [...balances.values()]
          .filter((item) => item.owed > 0.000001)
          .sort((a, b) => a.name.localeCompare(b.name));
      }

      function renderRecoveryAccounts(available, accountType) {
        const isDebtor = accountType === 'debtor';
        const label = isDebtor ? 'debtor' : 'creditor';
        const plural = isDebtor ? 'debtors' : 'creditors';
        const search = main.querySelector('[data-debtor-search]');
        if (!available.length) {
          debtorStatus.textContent = 'No available ' + plural + ' to recover.';
          debtorList.innerHTML = '';
          if (search) search.hidden = true;
          form.hidden = false;
          return;
        }
        debtorStatus.textContent = 'Select a ' + label + ':';
        if (search) search.hidden = false;
        const renderList = () => {
          const term = String(search && search.value || '').trim().toLocaleLowerCase();
          const filtered = term ? available.filter((item) => item.name.toLocaleLowerCase().includes(term)) : available;
          debtorList.innerHTML = filtered.map((item) =>
            '<button type="button" class="transaction-choice transaction-debtor-choice" data-debtor-name="' +
            escapeAttribute(item.name) + '" data-debtor-owed="' + item.owed + '">' +
            escapeHtml(item.name) + ' — ' + money(item.owed) + '</button>'
          ).join('');
          if (!filtered.length) debtorList.innerHTML = '<p class="transaction-instruction">No matching ' + plural + '.</p>';
        };
        if (search) search.oninput = renderList;
        if (!debtorList.dataset.bound) {
          debtorList.addEventListener('click', (event) => {
            const button = event.target.closest('[data-debtor-name]');
            if (!button || !debtorList.contains(button)) return;
            selectedDebtor = button.dataset.debtorName;
            selectedDebtorBalance = Number(button.dataset.debtorOwed);
            debtorBalance.textContent = activeRecoveryType === 'debtor'
              ? selectedDebtor + ' owes ' + money(selectedDebtorBalance) + '. Enter amount received.'
              : 'You owe ' + selectedDebtor + ' ' + money(selectedDebtorBalance) + '. Enter amount paid.';
            debtorBalance.hidden = false;
            form.elements.counterparty.value = selectedDebtor;
            form.hidden = false;
            form.elements.amount.focus();
          });
          debtorList.dataset.bound = 'true';
        }
        renderList();
      }

      async function loadRecoveryAccounts(accountType) {
        const plural = accountType === 'debtor' ? 'debtors' : 'creditors';
        const search = main.querySelector('[data-debtor-search]');
        activeRecoveryType = accountType;
        debtorStatus.textContent = 'Select a ' + (accountType === 'debtor' ? 'debtor who owes you' : 'creditor you owe') + '.';
        debtorList.innerHTML = '<p class="transaction-instruction">No saved ' + plural + ' are available yet.</p>';
        if (search) { search.value = ''; search.hidden = false; }
        form.hidden = false;
        try {
          const cacheKey = await getRecoveryCacheKey();
          const cached = readRecoveryAccountsCache(cacheKey, accountType);
          if (cached) renderRecoveryAccounts(cached, accountType);
          const records = await getBusinessTransactionsOnce();
          const fresh = buildOutstandingAccounts(records, accountType);
          writeRecoveryAccountsCache(records, cacheKey);
          if (activeRecoveryType === accountType && !selectedDebtor) renderRecoveryAccounts(fresh, accountType);
        } catch (error) {
          const cacheKey = await getRecoveryCacheKey().catch(() => null);
          if (!readRecoveryAccountsCache(cacheKey, accountType)) {
            debtorStatus.textContent = error.message || ('Could not load ' + plural + '.');
            form.hidden = false;
          }
        }
      }
      function loadDebtors() {
        return loadRecoveryAccounts('debtor');
      }

      function loadCreditors() {
        return loadRecoveryAccounts('creditor');
      }

      // Warm the shared data request without delaying the transaction page.
      // Recovery selection will reuse this in-flight request or its result.
      getBusinessTransactionsOnce().catch(() => {});
      const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[char]));
      const escapeAttribute = (value) => escapeHtml(value);
      const money = (value) => Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        if ((group === 'IN' || group === 'OUT') && !method) {
          feedback.textContent = 'Please select a payment method.';
          return;
        }
        if ((group === 'IN' && (category === 'LOAN RECEIVED' || category === 'DEBTORS RECOVER') ||
            group === 'OUT' && category === 'CREDITORS RECOVER') && method === 'CREDIT') {
          feedback.textContent = 'Choose Cash or Bank for this transaction.';
          return;
        }
        if (group === 'OUT' && method === 'BANK' && !chargesChoice) {
          feedback.textContent = 'Please choose whether there are bank charges.';
          return;
        }
        const amount = Math.round(Number(form.elements.amount.value) * 100) / 100;
        const description = form.elements.description.value.trim();
        const isDebtorRecovery = group === 'IN' && category === 'DEBTORS RECOVER';
        const isCreditorRecovery = group === 'OUT' && category === 'CREDITORS RECOVER';
        const counterpartyName = (isDebtorRecovery || isCreditorRecovery)
          ? String(selectedDebtor || '').trim()
          : form.elements.counterparty.value.trim();
        if ((isDebtorRecovery || isCreditorRecovery) && (!selectedDebtor || !selectedDebtorBalance)) {
          feedback.textContent = isCreditorRecovery ? 'Select an available creditor first.' : 'Select an available debtor first.';
          return;
        }
        const isLoan = group === 'IN' && category === 'LOAN RECEIVED';
        if (isLoan && !counterpartyName) {
          feedback.textContent = 'Enter the lender name.';
          return;
        }
        const records = [{
          group,
          category,
          amount,
          ...(method ? { method } : {}),
          ...(counterpartyName ? { counterpartyName } : {}),
          ...(isLoan ? { repaymentAmount: Math.round(Number(form.elements.repaymentAmount.value) * 100) / 100 } : {}),
          ...(!isLoan ? { description } : {})
        }];
        if ((isDebtorRecovery || isCreditorRecovery) && amount > selectedDebtorBalance) {
          const excess = Math.round((amount - selectedDebtorBalance) * 100) / 100;
          const recordInterest = window.confirm(
            'The amount exceeds the debtor balance by ' + money(excess) +
            '. Record the excess as ' + (isCreditorRecovery ? 'Interest Paid' : 'Interest Received') + '? Select Cancel to save nothing.'
          );
          if (!recordInterest) {
            feedback.textContent = 'Nothing was saved.';
            return;
          }
          records[0].amount = selectedDebtorBalance;
          records.push({
            group: isCreditorRecovery ? 'OUT' : 'IN',
            category: isCreditorRecovery ? 'INTEREST PAID' : 'INTEREST RECEIVED',
            amount: excess,
            method,
            counterpartyName,
            description: isCreditorRecovery ? 'Excess paid to creditor as interest' : 'Excess received from debtor as interest'
          });
        }
        if (group === 'OUT' && method === 'BANK' && chargesChoice === 'YES') {
          const charges = Math.round(Number(form.elements.charges.value) * 100) / 100;
          records.push({
            group: 'OUT',
            category: 'BANK CHARGES',
            amount: charges,
            method: 'BANK',
            counterpartyName,
            description: 'Bank charges for related transaction'
          });
        }
        try {
          const authenticated = window.JAMAL && window.JAMAL.isAuthenticated
            ? await window.JAMAL.isAuthenticated
            : false;
          if (!authenticated) {
            pendingRecords = records;
            window.dispatchEvent(new CustomEvent('jamal:require-login'));
            feedback.textContent = 'Sign in with Google to save this transaction.';
            return;
          }
        } catch (error) {
          pendingRecords = records;
          window.dispatchEvent(new CustomEvent('jamal:require-login'));
          feedback.textContent = 'Sign in with Google to save this transaction.';
          return;
        }
        await saveRecords(records);
      });

      function calculateAvailableBalance(records, paymentMethod) {
        let balance = 0;
        records.forEach((record) => {
          const recordGroup = String(record.group || '').trim().toUpperCase();
          const recordCategory = String(record.category || '').trim().toUpperCase();
          const recordMethod = String(record.method || '').trim().toUpperCase();
          const recordAmount = Number(record.amount);
          if (!Number.isFinite(recordAmount) || recordAmount <= 0) return;

          if (recordGroup === 'IN' && recordMethod === paymentMethod) {
            balance += recordAmount;
          } else if (recordGroup === 'OUT' && recordMethod === paymentMethod) {
            balance -= recordAmount;
          } else if (recordGroup === 'CONTRA' || recordGroup === 'DEPOSIT' || recordGroup === 'CASH WITHDRAWAL') {
            const isWithdrawal = recordGroup === 'CASH WITHDRAWAL' ||
              recordCategory === 'WITHDRAWAL' || recordCategory === 'CASH WITHDRAWAL';
            if (paymentMethod === 'CASH') balance += isWithdrawal ? recordAmount : -recordAmount;
            if (paymentMethod === 'BANK') balance += isWithdrawal ? -recordAmount : recordAmount;
          }
        });
        return Math.round(balance * 100) / 100;
      }

      function openLoanPrompt(records, amount, paymentMethod) {
        pendingLoanRecords = records;
        pendingLoanAmount = Math.round(amount * 100) / 100;
        pendingLoanMethod = paymentMethod;
        loanWarning.textContent = 'Your ' + paymentMethod.toLowerCase() +
          ' balance is short by ' + money(pendingLoanAmount) + '. Choose Take a Loan to enter the loan details.';
        loanForm.elements.loanAmount.value = pendingLoanAmount.toFixed(2);
        loanForm.elements.loanRepayment.value = '';
        loanForm.elements.loanLender.value = '';
        loanMethodLabel.textContent = paymentMethod;
        loanPrompt.hidden = false;
        loanForm.hidden = true;
      }

      loanOpen.addEventListener('click', () => {
        if (!pendingLoanRecords || !pendingLoanAmount || !pendingLoanMethod) return;
        loanPrompt.hidden = true;
        loanForm.hidden = false;
        loanForm.elements.loanLender.focus();
      });

      loanCancelButtons.forEach((button) => {
        button.addEventListener('click', () => {
          pendingLoanRecords = null;
          pendingLoanAmount = 0;
          pendingLoanMethod = '';
          loanPrompt.hidden = true;
          loanForm.hidden = true;
          feedback.textContent = 'Transaction cancelled. Nothing was saved.';
        });
      });

      loanForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!pendingLoanRecords || !pendingLoanAmount || !pendingLoanMethod || !loanForm.reportValidity()) return;
        const loan = {
          group: 'IN',
          category: 'LOAN RECEIVED',
          amount: pendingLoanAmount,
          method: pendingLoanMethod,
          counterpartyName: loanForm.elements.loanLender.value.trim(),
          repaymentAmount: Math.round(Number(loanForm.elements.loanRepayment.value) * 100) / 100,
          // Loan entries use the lender name as their ledger detail; no extra description is needed.
        };
        if (!loan.counterpartyName || !Number.isFinite(loan.repaymentAmount) || loan.repaymentAmount <= 0) {
          feedback.textContent = 'Enter valid lender and repayment details.';
          return;
        }
        const recordsToSave = [loan, ...pendingLoanRecords];
        pendingLoanRecords = null;
        pendingLoanAmount = 0;
        pendingLoanMethod = '';
        loanPrompt.hidden = true;
        loanForm.hidden = true;
        await saveRecords(recordsToSave, true);
      });

      async function saveRecords(records, skipFundsCheck) {
        const buttons = form.querySelectorAll('button');
        buttons.forEach((button) => { button.disabled = true; });
        feedback.textContent = 'Saving transaction...';
        try {
          if (!window.JAMAL || !window.JAMAL.isAuthenticated || !(await window.JAMAL.isAuthenticated)) {
            window.dispatchEvent(new CustomEvent('jamal:require-login'));
            throw new Error('Please sign in with Google before saving.');
          }
          if (!window.JAMAL.ready || !window.JAMAL.saveTransactionGroup) {
            throw new Error('JAMAL database service is not ready. Please refresh and try again.');
          }
          await window.JAMAL.ready;

          if (!skipFundsCheck) {
            const outgoing = new Map();
            records.forEach((record) => {
              if (String(record.group || '').toUpperCase() !== 'OUT') return;
              const paymentMethod = String(record.method || '').toUpperCase();
              if (paymentMethod !== 'CASH' && paymentMethod !== 'BANK') return;
              outgoing.set(paymentMethod, (outgoing.get(paymentMethod) || 0) + Number(record.amount || 0));
            });
            if (outgoing.size) {
              const existingRecords = await window.JAMAL.getBusinessTransactions();
              for (const [paymentMethod, outgoingAmount] of outgoing.entries()) {
                const available = calculateAvailableBalance(existingRecords, paymentMethod);
                const shortage = Math.round((outgoingAmount - available) * 100) / 100;
                if (shortage > 0.009) {
                  buttons.forEach((button) => { button.disabled = false; });
                  openLoanPrompt(records, shortage, paymentMethod);
                  feedback.textContent = 'You have insufficient ' +
                    (paymentMethod === 'CASH' ? 'cash' : 'bank') + ' balance.';
                  return;
                }
              }
            }
          }

          const savedGroup = await window.JAMAL.saveTransactionGroup(records);
          if (!businessTransactionsCache && businessTransactionsPromise) {
            try { await businessTransactionsPromise; } catch (_error) {}
          }
          if (businessTransactionsCache) {
            const ids = savedGroup && Array.isArray(savedGroup.ids) ? savedGroup.ids : [];
            records.forEach((record, index) => {
              businessTransactionsCache.push({ ...record, id: ids[index] || '', createdAt: new Date().toISOString() });
            });
            const cacheKey = await getRecoveryCacheKey();
            writeRecoveryAccountsCache(businessTransactionsCache, cacheKey);
          } else {
            const cacheKey = await getRecoveryCacheKey();
            if (cacheKey) {
              try { window.localStorage.removeItem(cacheKey); } catch (_error) {}
            }
          }
          const hasLoan = records.some((record) =>
            String(record.category || '').toUpperCase() === 'LOAN RECEIVED'
          );
          feedback.textContent = hasLoan
            ? 'Loan Received and the original transaction saved successfully.'
            : records.length === 2
              ? (records[1].category === 'INTEREST RECEIVED'
                ? 'Debtors Recover and Interest Received saved successfully.'
                : records[1].category === 'INTEREST PAID'
                  ? 'Creditors Recover and Interest Paid saved successfully.'
                  : 'Transaction and separate bank charges transaction saved successfully.')
              : 'Transaction saved successfully.';
          if (typeof navigate === 'function') {
            navigate('business');
          } else {
            window.dispatchEvent(new CustomEvent('jamal:navigate', {
              detail: { section: 'business' }
            }));
          }
        } catch (error) {
          console.error('JAMAL transaction save failed:', error);
          feedback.textContent = error.message || 'Could not save transaction. Please try again.';
          buttons.forEach((button) => { button.disabled = false; });
        }
      }
    }
  };
})();
