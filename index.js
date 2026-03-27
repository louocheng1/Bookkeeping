document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('expense-form');
    const expenseList = document.getElementById('expense-list');
    const totalBalanceEl = document.getElementById('total-balance');
    const totalIncomeEl = document.getElementById('total-income');
    const totalExpenseEl = document.getElementById('total-expense');
    
    const clearAllBtn = document.getElementById('clear-all');
    const exportJsonBtn = document.getElementById('export-json');
    const exportExcelBtn = document.getElementById('export-excel');
    const importBtn = document.getElementById('import-btn');
    const importFileInput = document.getElementById('import-file');
    
    const typeBtns = document.querySelectorAll('.toggle-btn');
    const catSelect = document.getElementById('category');

    let currentType = 'expense';
    let expenses = JSON.parse(localStorage.getItem('expenses_v2')) || [];

    const categories = {
        expense: ['飲食', '交通', '娛樂', '購物', '居住', '醫療', '其他'],
        income: ['薪資', '獎金', '投資', '零用錢', '兼職', '其他']
    };

    function renderCategories(type) {
        catSelect.innerHTML = '<option value="" disabled selected hidden>請選擇類別</option>';
        categories[type].forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat;
            catSelect.appendChild(opt);
        });
    }

    function updateUI() {
        // Calculations
        const income = expenses.filter(i => i.type === 'income').reduce((sum, item) => sum + parseFloat(item.amount), 0);
        const expense = expenses.filter(i => i.type === 'expense').reduce((sum, item) => sum + parseFloat(item.amount), 0);
        const balance = income - expense;

        totalBalanceEl.textContent = `$${balance.toLocaleString()}`;
        totalIncomeEl.textContent = `$${income.toLocaleString()}`;
        totalExpenseEl.textContent = `$${expense.toLocaleString()}`;

        // Color coding balance
        totalBalanceEl.style.color = balance >= 0 ? '#fff' : '#fca5a5';

        // Render List
        if (expenses.length === 0) {
            expenseList.innerHTML = '<div class="empty-state">尚無紀錄</div>';
            return;
        }

        expenseList.innerHTML = '';
        expenses.slice().reverse().forEach((item, index) => {
            const actualIndex = expenses.length - 1 - index;
            const div = document.createElement('div');
            div.className = `expense-item ${item.type}`;
            div.innerHTML = `
                <div class="item-main">
                    <span class="item-name">${escapeHtml(item.desc)}</span>
                    <span class="item-tag">${item.category}</span>
                </div>
                <div style="display: flex; align-items: center;">
                    <span class="item-amount">${item.type === 'income' ? '+' : '-'}$${parseFloat(item.amount).toLocaleString()}</span>
                    <button class="delete-btn" onclick="deleteItem(${actualIndex})">✕</button>
                </div>
            `;
            expenseList.appendChild(div);
        });
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    window.deleteItem = (index) => {
        expenses.splice(index, 1);
        localStorage.setItem('expenses_v2', JSON.stringify(expenses));
        updateUI();
    };

    // Toggle Logic
    typeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            typeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentType = btn.dataset.type;
            renderCategories(currentType);
        });
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const descInput = document.getElementById('desc');
        const amountInput = document.getElementById('amount');
        const catInput = document.getElementById('category');

        const desc = descInput.value.trim();
        const amount = amountInput.value.trim();
        const category = catInput.value;

        [descInput, amountInput, catInput].forEach(el => el.classList.remove('invalid'));

        let hasError = false;
        if (!desc) { descInput.classList.add('invalid'); hasError = true; }
        if (!amount || parseFloat(amount) <= 0) { amountInput.classList.add('invalid'); hasError = true; }
        if (!category) { catInput.classList.add('invalid'); hasError = true; }

        if (hasError) return;

        expenses.push({ 
            desc, 
            amount, 
            category, 
            type: currentType,
            date: new Date().toISOString() 
        });
        localStorage.setItem('expenses_v2', JSON.stringify(expenses));

        form.reset();
        renderCategories(currentType); // Reset select after form reset
        descInput.focus();
        updateUI();
    });

    clearAllBtn.addEventListener('click', () => {
        if (confirm('確定要清除所有紀錄嗎？')) {
            expenses = [];
            localStorage.setItem('expenses_v2', JSON.stringify(expenses));
            updateUI();
        }
    });

    exportJsonBtn.addEventListener('click', () => {
        if (expenses.length === 0) {
            alert('尚無資料可導出');
            return;
        }
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(expenses, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", `expenses_backup_${new Date().toISOString().split('T')[0]}.json`);
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    });

    exportExcelBtn.addEventListener('click', () => {
        if (expenses.length === 0) {
            alert('尚無資料可導出');
            return;
        }

        const headers = ['日期', '類型', '標題', '類別', '金額'];
        const rows = expenses.map(item => [
            new Date(item.date).toLocaleString('zh-TW'),
            item.type === 'income' ? '收入' : '支出',
            item.desc,
            item.category,
            item.amount
        ]);

        let csvContent = headers.join(',') + '\n';
        rows.forEach(row => {
            csvContent += row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',') + '\n';
        });

        // Add UTF-8 BOM for Excel compatibility
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `記帳資料_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    // Import Logic
    importBtn.addEventListener('click', () => {
        importFileInput.click();
    });

    importFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const importedData = JSON.parse(event.target.result);
                
                if (!Array.isArray(importedData)) {
                    throw new Error('資料格式不正確 (應為數組)');
                }

                if (confirm(`成功讀取 ${importedData.length} 筆紀錄。要將其「合併」至現有紀錄嗎？\n(取消則會覆蓋現有紀錄)`)) {
                    expenses = [...expenses, ...importedData];
                } else {
                    if (confirm('確定要「覆蓋」現有紀錄嗎？此動作無法復原。')) {
                        expenses = importedData;
                    } else {
                        return;
                    }
                }

                localStorage.setItem('expenses_v2', JSON.stringify(expenses));
                updateUI();
                alert('資料匯入成功！');
            } catch (err) {
                alert('匯入失敗：' + err.message);
            }
            // Reset input
            importFileInput.value = '';
        };
        reader.readAsText(file);
    });

    // Initial Load
    renderCategories('expense');
    updateUI();
});
