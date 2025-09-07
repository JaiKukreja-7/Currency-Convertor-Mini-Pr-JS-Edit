// DOM Elements
const fromSelect = document.getElementById('from-currency');
const toSelect = document.getElementById('to-currency');
const amountInput = document.getElementById('amount');
const resultSection = document.getElementById('result-section');
const resultDisplay = document.getElementById('result-display');
const exchangeRateSpan = document.getElementById('exchange-rate');
const lastUpdatedSpan = document.getElementById('last-updated');
const swapBtn = document.getElementById('swap-currencies');
const converterForm = document.getElementById('converter-form');
const popularRatesContainer = document.getElementById('popular-rates');
const logoutBtn = document.querySelector('.logout-btn');

// Currency data with country codes for flags
const currencies = {
  'USD': { name: 'US Dollar', flag: '🇺🇸' },
  'EUR': { name: 'Euro', flag: '🇪🇺' },
  'GBP': { name: 'British Pound', flag: '🇬🇧' },
  'JPY': { name: 'Japanese Yen', flag: '🇯🇵' },
  'AUD': { name: 'Australian Dollar', flag: '🇦🇺' },
  'CAD': { name: 'Canadian Dollar', flag: '🇨🇦' },
  'CHF': { name: 'Swiss Franc', flag: '🇨🇭' },
  'CNY': { name: 'Chinese Yuan', flag: '🇨🇳' },
  'INR': { name: 'Indian Rupee', flag: '🇮🇳' },
  'KRW': { name: 'South Korean Won', flag: '🇰🇷' },
  'SGD': { name: 'Singapore Dollar', flag: '🇸🇬' },
  'HKD': { name: 'Hong Kong Dollar', flag: '🇭🇰' },
  'NZD': { name: 'New Zealand Dollar', flag: '🇳🇿' },
  'MXN': { name: 'Mexican Peso', flag: '🇲🇽' },
  'BRL': { name: 'Brazilian Real', flag: '🇧🇷' },
  'ZAR': { name: 'South African Rand', flag: '🇿🇦' },
  'RUB': { name: 'Russian Ruble', flag: '🇷🇺' },
  'TRY': { name: 'Turkish Lira', flag: '🇹🇷' },
  'SEK': { name: 'Swedish Krona', flag: '🇸🇪' },
  'NOK': { name: 'Norwegian Krone', flag: '🇳🇴' }
};

const popularPairs = [
  ['USD', 'EUR'],
  ['GBP', 'USD'],
  ['USD', 'JPY'],
  ['EUR', 'GBP'],
  ['AUD', 'USD'],
  ['USD', 'CAD']
];

// Notification system
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.innerHTML = `
    <div style="
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${type === 'error' ? 'var(--error-color)' : type === 'success' ? 'var(--success-color)' : 'var(--primary-color)'};
      color: white;
      padding: 16px 24px;
      border-radius: 12px;
      box-shadow: var(--shadow-lg);
      z-index: 1000;
      animation: slideInRight 0.3s ease-out;
      max-width: 400px;
      backdrop-filter: blur(10px);
    ">
      <div style="display: flex; align-items: center; gap: 8px;">
        <i class="fas ${type === 'error' ? 'fa-exclamation-circle' : type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
      </div>
    </div>
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.3s ease-in';
    setTimeout(() => {
      if (notification.parentNode) {
        document.body.removeChild(notification);
      }
    }, 300);
  }, 5000);
}

// Populate currency selects
function populateSelects() {
  const currencyKeys = Object.keys(currencies);
  
  currencyKeys.forEach(code => {
    const currency = currencies[code];
    
    // Create option for "from" select
    const option1 = document.createElement('option');
    option1.value = code;
    option1.textContent = `${currency.flag} ${code} - ${currency.name}`;
    fromSelect.appendChild(option1);
    
    // Create option for "to" select
    const option2 = document.createElement('option');
    option2.value = code;
    option2.textContent = `${currency.flag} ${code} - ${currency.name}`;
    toSelect.appendChild(option2);
  });
  
  // Set default values
  fromSelect.value = 'USD';
  toSelect.value = 'EUR';
  
  updateFlags();
}

// Update flag displays
function updateFlags() {
  const fromFlag = document.getElementById('from-flag');
  const toFlag = document.getElementById('to-flag');
  
  if (fromFlag && currencies[fromSelect.value]) {
    fromFlag.textContent = currencies[fromSelect.value].flag;
  }
  
  if (toFlag && currencies[toSelect.value]) {
    toFlag.textContent = currencies[toSelect.value].flag;
  }
}

// Swap currencies
function swapCurrencies() {
  const fromValue = fromSelect.value;
  const toValue = toSelect.value;
  
  fromSelect.value = toValue;
  toSelect.value = fromValue;
  
  updateFlags();
  
  // Add rotation animation
  swapBtn.style.transform = 'rotate(180deg)';
  setTimeout(() => {
    swapBtn.style.transform = 'rotate(0deg)';
  }, 300);
  
  // Auto-convert if amount is entered
  if (amountInput.value && parseFloat(amountInput.value) > 0) {
    convertCurrency();
  }
}

// Convert currency
async function convertCurrency(showLoader = true) {
  const from = fromSelect.value;
  const to = toSelect.value;
  const amount = parseFloat(amountInput.value);
  
  if (isNaN(amount) || amount <= 0) {
    showNotification('Please enter a valid amount greater than zero', 'error');
    return;
  }
  
  if (from === to) {
    resultDisplay.textContent = `${amount.toFixed(2)} ${from}`;
    exchangeRateSpan.textContent = '1.00000';
    lastUpdatedSpan.textContent = 'Just now';
    resultSection.style.display = 'block';
    return;
  }
  
  // Show loading state
  if (showLoader) {
    const convertBtn = document.querySelector('.convert-btn');
    const originalContent = convertBtn.innerHTML;
    convertBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Converting...';
    convertBtn.disabled = true;
    
    // Reset button after operation
    const resetButton = () => {
      convertBtn.innerHTML = originalContent;
      convertBtn.disabled = false;
    };
    
    setTimeout(resetButton, 2000);
  }
  
  try {
    const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${from}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.rates || !data.rates[to]) {
      throw new Error('Conversion rate not found for selected currency');
    }
    
    const rate = data.rates[to];
    const converted = (amount * rate).toFixed(2);
    
    // Animate result display
    resultSection.style.display = 'block';
    resultDisplay.style.opacity = '0';
    resultDisplay.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
      resultDisplay.textContent = `${formatNumber(converted)} ${to}`;
      exchangeRateSpan.textContent = `1 ${from} = ${rate.toFixed(5)} ${to}`;
      lastUpdatedSpan.textContent = `Last updated: ${new Date().toLocaleTimeString()}`;
      
      resultDisplay.style.transition = 'all 0.3s ease';
      resultDisplay.style.opacity = '1';
      resultDisplay.style.transform = 'translateY(0)';
    }, 100);
    
    if (showLoader) {
      showNotification(`Converted ${formatNumber(amount)} ${from} to ${formatNumber(converted)} ${to}`, 'success');
    }
    
  } catch (error) {
    console.error('Conversion error:', error);
    showNotification('Error fetching exchange rates. Please try again later.', 'error');
    resultSection.style.display = 'none';
  }
}

// Format numbers with commas
function formatNumber(num) {
  return parseFloat(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// Load popular rates
async function loadPopularRates() {
  try {
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    const data = await response.json();
    
    popularRatesContainer.innerHTML = '';
    
    popularPairs.forEach(([from, to]) => {
      let rate;
      if (from === 'USD') {
        rate = data.rates[to];
      } else if (to === 'USD') {
        rate = 1 / data.rates[from];
      } else {
        rate = data.rates[to] / data.rates[from];
      }
      
      if (rate) {
        const rateItem = document.createElement('div');
        rateItem.className = 'rate-item';
        rateItem.innerHTML = `
          <span class="rate-pair">${currencies[from].flag} ${from}/${to}</span>
          <span class="rate-value-small">${rate.toFixed(4)}</span>
        `;
        
        // Add click handler to set currencies
        rateItem.addEventListener('click', () => {
          fromSelect.value = from;
          toSelect.value = to;
          updateFlags();
          
          if (amountInput.value && parseFloat(amountInput.value) > 0) {
            convertCurrency(false);
          }
        });
        
        popularRatesContainer.appendChild(rateItem);
      }
    });
  } catch (error) {
    console.error('Error loading popular rates:', error);
    popularRatesContainer.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 16px;">Unable to load rates</div>';
  }
}

// Quick amount buttons
function setupQuickAmounts() {
  const amountButtons = document.querySelectorAll('.amount-btn');
  amountButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const amount = btn.dataset.amount;
      amountInput.value = amount;
      
      // Add active state animation
      btn.style.transform = 'scale(0.95)';
      setTimeout(() => {
        btn.style.transform = 'scale(1)';
      }, 150);
      
      // Auto-convert
      if (fromSelect.value && toSelect.value) {
        convertCurrency(false);
      }
    });
  });
}

// Event listeners
converterForm.addEventListener('submit', (e) => {
  e.preventDefault();
  convertCurrency();
});

swapBtn.addEventListener('click', swapCurrencies);

fromSelect.addEventListener('change', () => {
  updateFlags();
  if (amountInput.value && parseFloat(amountInput.value) > 0) {
    convertCurrency(false);
  }
});

toSelect.addEventListener('change', () => {
  updateFlags();
  if (amountInput.value && parseFloat(amountInput.value) > 0) {
    convertCurrency(false);
  }
});

amountInput.addEventListener('input', () => {
  if (amountInput.value && parseFloat(amountInput.value) > 0) {
    // Debounce the conversion
    clearTimeout(window.convertTimeout);
    window.convertTimeout = setTimeout(() => {
      convertCurrency(false);
    }, 500);
  }
});

// Logout functionality
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    showNotification('Logging out...', 'info');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1000);
  });
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey) {
    switch (e.key) {
      case 'Enter':
        e.preventDefault();
        convertCurrency();
        break;
      case 'r':
        e.preventDefault();
        swapCurrencies();
        break;
    }
  }
});

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  // Add loading animation
  document.body.style.opacity = '0';
  setTimeout(() => {
    document.body.style.transition = 'opacity 0.5s ease-in';
    document.body.style.opacity = '1';
  }, 100);
  
  populateSelects();
  setupQuickAmounts();
  loadPopularRates();
  
  // Focus amount input
  amountInput.focus();
  
  // Add smooth animations to elements
  const elements = document.querySelectorAll('.converter-box, .rates-panel');
  elements.forEach((el, index) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    setTimeout(() => {
      el.style.transition = 'all 0.6s ease-out';
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    }, 200 + (index * 100));
  });
  
  showNotification('Welcome to FluxRate! Enter an amount to get started.', 'info');
});