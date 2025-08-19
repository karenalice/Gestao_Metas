// === CONFIGURAÇÕES GLOBAIS ===
const CONFIG = {
    meses: [
        "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ],
    linhasPorPeriodicidade: {
        mensal: 1,
        bimestral: 2,
        trimestral: 3,
        quadrimestral: 4,
        semestral: 6,
        anual: 12
    },
    animationDuration: 300,
    debounceDelay: 500
};

// === UTILITÁRIOS ===
const Utils = {
    // Debounce function
    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Formatação de moeda
    formatCurrency: (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    },

    // Formatação de porcentagem
    formatPercentage: (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'percent',
            minimumFractionDigits: 2
        }).format(value / 100);
    },

    // Validação de email
    isValidEmail: (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    // Animação suave para scroll
    smoothScroll: (target, duration = 800) => {
        const targetElement = document.querySelector(target);
        if (!targetElement) return;

        const targetPosition = targetElement.offsetTop - 80;
        const startPosition = window.pageYOffset;
        const distance = targetPosition - startPosition;
        let startTime = null;

        function animation(currentTime) {
            if (startTime === null) startTime = currentTime;
            const timeElapsed = currentTime - startTime;
            const run = ease(timeElapsed, startPosition, distance, duration);
            window.scrollTo(0, run);
            if (timeElapsed < duration) requestAnimationFrame(animation);
        }

        function ease(t, b, c, d) {
            t /= d / 2;
            if (t < 1) return c / 2 * t * t + b;
            t--;
            return -c / 2 * (t * (t - 2) - 1) + b;
        }

        requestAnimationFrame(animation);
    },

    // Mostrar notificação toast
    showToast: (message, type = 'info', duration = 3000) => {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
        `;

        document.body.appendChild(toast);

        // Trigger animation
        setTimeout(() => toast.classList.add('show'), 100);

        // Remove after duration
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => document.body.removeChild(toast), 300);
        }, duration);
    }
};

// === GERENCIAMENTO DE ESTADO ===
const AppState = {
    currentStep: 1,
    formData: {},
    isSubmitting: false,
    
    setState: function(newState) {
        Object.assign(this, newState);
        this.notifyObservers();
    },

    observers: [],
    
    subscribe: function(callback) {
        this.observers.push(callback);
    },
    
    notifyObservers: function() {
        this.observers.forEach(callback => callback(this));
    }
};

// === GERENCIAMENTO DO HEADER ===
class HeaderManager {
    constructor() {
        this.header = document.querySelector('.header');
        this.menuToggle = document.querySelector('.menu-toggle');
        this.navMenu = document.querySelector('.nav-menu');
        this.navLinks = document.querySelectorAll('.nav-link');
        
        this.init();
    }

    init() {
        this.setupScrollEffect();
        this.setupMobileMenu();
        this.setupSmoothScrolling();
        this.setupActiveNavigation();
    }

    setupScrollEffect() {
        let lastScrollY = window.scrollY;
        
        window.addEventListener('scroll', Utils.debounce(() => {
            const currentScrollY = window.scrollY;
            
            if (currentScrollY > 100) {
                this.header.classList.add('scrolled');
            } else {
                this.header.classList.remove('scrolled');
            }
            
            // Hide/show header on scroll
            if (currentScrollY > lastScrollY && currentScrollY > 200) {
                this.header.style.transform = 'translateY(-100%)';
            } else {
                this.header.style.transform = 'translateY(0)';
            }
            
            lastScrollY = currentScrollY;
        }, 100));
    }

    setupMobileMenu() {
        this.menuToggle.addEventListener('click', () => {
            this.menuToggle.classList.toggle('active');
            this.navMenu.classList.toggle('active');
            document.body.classList.toggle('menu-open');
        });

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!this.header.contains(e.target) && this.navMenu.classList.contains('active')) {
                this.closeMobileMenu();
            }
        });

        // Close menu on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.navMenu.classList.contains('active')) {
                this.closeMobileMenu();
            }
        });
    }

    closeMobileMenu() {
        this.menuToggle.classList.remove('active');
        this.navMenu.classList.remove('active');
        document.body.classList.remove('menu-open');
    }

    setupSmoothScrolling() {
        this.navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                const href = link.getAttribute('href');
                if (href.startsWith('#')) {
                    e.preventDefault();
                    Utils.smoothScroll(href);
                    this.closeMobileMenu();
                }
            });
        });
    }

    setupActiveNavigation() {
        const sections = document.querySelectorAll('section[id]');
        
        window.addEventListener('scroll', Utils.debounce(() => {
            const scrollPosition = window.scrollY + 100;
            
            sections.forEach(section => {
                const sectionTop = section.offsetTop;
                const sectionHeight = section.offsetHeight;
                const sectionId = section.getAttribute('id');
                
                if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                    this.navLinks.forEach(link => {
                        link.classList.remove('active');
                        if (link.getAttribute('href') === `#${sectionId}`) {
                            link.classList.add('active');
                        }
                    });
                }
            });
        }, 100));
    }
}

// === GERENCIAMENTO DO FORMULÁRIO ===
class FormManager {
    constructor() {
        this.form = document.getElementById('form-metas');
        this.steps = document.querySelectorAll('.form-step');
        this.progressSteps = document.querySelectorAll('.progress-step');
        this.btnAnterior = document.getElementById('btn-anterior');
        this.btnProximo = document.getElementById('btn-proximo');
        this.btnSalvar = document.getElementById('btn-salvar');
        this.containerValores = document.getElementById('container-valores');
        this.tplLinha = document.getElementById('tpl-linha');
        
        this.currentStep = 1;
        this.totalSteps = this.steps.length;
        
        this.init();
    }

    init() {
        this.setupFormNavigation();
        this.setupFormValidation();
        this.setupDynamicFields();
        this.setupFormSubmission();
        this.setupAutoSave();
        
        // Initialize first step
        this.showStep(1);
    }

    setupFormNavigation() {
        this.btnProximo.addEventListener('click', () => {
            if (this.validateCurrentStep()) {
                this.nextStep();
            }
        });

        this.btnAnterior.addEventListener('click', () => {
            this.previousStep();
        });
    }

    setupFormValidation() {
        // Real-time validation
        const inputs = this.form.querySelectorAll('input, select');
        inputs.forEach(input => {
            input.addEventListener('blur', () => this.validateField(input));
            input.addEventListener('input', Utils.debounce(() => this.validateField(input), CONFIG.debounceDelay));
        });

        // CIA field formatting
        const ciaInput = document.getElementById('cia');
        ciaInput.addEventListener('input', (e) => {
            e.target.value = e.target.value
                .replace(/[^A-Za-z0-9]/g, '')
                .toUpperCase()
                .slice(0, 3);
        });

        // Date field default value
        const dataAtualização = document.getElementById('data-atualizacao');
        if (!dataAtualização.value) {
            dataAtualização.value = new Date().toISOString().split('T')[0];
        }
    }

    setupDynamicFields() {
        const metodoSelect = document.getElementById('metodo');
        const periodicidadeSelect = document.getElementById('periodicidade');

        metodoSelect.addEventListener('change', () => this.renderValores());
        periodicidadeSelect.addEventListener('change', () => this.renderValores());
    }

    setupFormSubmission() {
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitForm();
        });
    }

    setupAutoSave() {
        // Auto-save form data to localStorage
        const inputs = this.form.querySelectorAll('input, select');
        inputs.forEach(input => {
            input.addEventListener('change', () => {
                this.saveFormData();
            });
        });

        // Load saved data on page load
        this.loadFormData();
    }

    validateField(field) {
        const feedback = field.parentNode.querySelector('.input-feedback');
        let isValid = true;
        let message = '';

        // Remove previous validation classes
        field.classList.remove('valid', 'invalid');

        // Required field validation
        if (field.hasAttribute('required') && !field.value.trim()) {
            isValid = false;
            message = 'Este campo é obrigatório';
        }

        // Specific field validations
        switch (field.type) {
            case 'email':
                if (field.value && !Utils.isValidEmail(field.value)) {
                    isValid = false;
                    message = 'Email inválido';
                }
                break;
            case 'number':
                if (field.value && (isNaN(field.value) || field.value < 0)) {
                    isValid = false;
                    message = 'Valor numérico inválido';
                }
                break;
        }

        // Pattern validation
        if (field.pattern && field.value && !new RegExp(field.pattern).test(field.value)) {
            isValid = false;
            message = 'Formato inválido';
        }

        // Update field appearance
        field.classList.add(isValid ? 'valid' : 'invalid');

        // Update feedback
        if (feedback) {
            feedback.className = `input-feedback ${isValid ? 'success' : 'error'}`;
            feedback.innerHTML = isValid 
                ? '<i class="fas fa-check"></i> Válido'
                : `<i class="fas fa-exclamation-triangle"></i> ${message}`;
        }

        return isValid;
    }

    validateCurrentStep() {
        const currentStepElement = this.steps[this.currentStep - 1];
        const fields = currentStepElement.querySelectorAll('input[required], select[required]');
        let isValid = true;

        fields.forEach(field => {
            if (!this.validateField(field)) {
                isValid = false;
            }
        });

        if (!isValid) {
            Utils.showToast('Por favor, corrija os erros antes de continuar', 'error');
        }

        return isValid;
    }

    showStep(stepNumber) {
        // Hide all steps
        this.steps.forEach(step => {
            step.classList.remove('active');
        });

        // Show current step
        this.steps[stepNumber - 1].classList.add("active");

        // Render values if on step 2
        if (stepNumber === 2) {
            this.renderValores();
        }

        // Update progress indicator
        this.progressSteps.forEach((step, index) => {
            step.classList.remove('active', 'completed');
            if (index + 1 < stepNumber) {
                step.classList.add('completed');
            } else if (index + 1 === stepNumber) {
                step.classList.add('active');
            }
        });

        // Update navigation buttons
        this.btnAnterior.style.display = stepNumber === 1 ? 'none' : 'inline-flex';
        this.btnProximo.style.display = stepNumber === this.totalSteps ? 'none' : 'inline-flex';
        this.btnSalvar.style.display = stepNumber === this.totalSteps ? 'inline-flex' : 'none';

        // Generate summary on last step
        if (stepNumber === this.totalSteps) {
            this.generateSummary();
        }

        this.currentStep = stepNumber;
        AppState.setState({ currentStep: stepNumber });
    }

    nextStep() {
        if (this.currentStep < this.totalSteps) {
            this.showStep(this.currentStep + 1);
        }
    }

    previousStep() {
        if (this.currentStep > 1) {
            this.showStep(this.currentStep - 1);
        }
    }

    renderValores() {
        const metodo = document.getElementById('metodo').value;
        const periodicidade = document.getElementById('periodicidade').value;

        this.containerValores.innerHTML = '';

        if (!metodo || !periodicidade) return;

        const numLinhas = CONFIG.linhasPorPeriodicidade[periodicidade] || 0;

        for (let i = 1; i <= numLinhas; i++) {
            const node = this.tplLinha.content.cloneNode(true);

            // Configure month select
            const selMes = node.querySelector('.campo-mes');
            CONFIG.meses.forEach((mes, idx) => {
                const option = document.createElement('option');
                option.value = String(idx + 1).padStart(2, '0');
                option.textContent = mes;
                selMes.appendChild(option);
            });

            // Set unique names
            selMes.name = `${periodicidade}_mes_${i}`;

            const grupoValor = node.querySelector('.grupo-valor');
            const inputValor = grupoValor.querySelector('input');
            inputValor.name = `${periodicidade}_valor_${i}`;

            const grupoShare = node.querySelector('.grupo-share');
            const inputShare = grupoShare.querySelector('input');
            inputShare.name = `${periodicidade}_share_${i}`;

            const inputSubtotal = node.querySelector('.campo-subtotal');
            inputSubtotal.name = `${periodicidade}_subtotal_${i}`;

            // Update period number
            const periodoNumero = node.querySelector('.periodo-numero');
            periodoNumero.textContent = i;

            // Show/hide fields based on method
            if (metodo === 'share') {
                grupoValor.style.display = 'none';
                grupoShare.style.display = 'block';
                inputValor.required = false;
                inputShare.required = true;
            } else {
                grupoValor.style.display = 'block';
                grupoShare.style.display = 'none';
                inputValor.required = true;
                inputShare.required = false;
            }

            // Add auto-calculation
            const valueInput = metodo === 'share' ? inputShare : inputValor;
            valueInput.addEventListener('input', () => {
                inputSubtotal.value = valueInput.value;
            });

            this.containerValores.appendChild(node);
        }

        // Add validation to new fields
        const newInputs = this.containerValores.querySelectorAll('input, select');
        newInputs.forEach(input => {
            input.addEventListener('blur', () => this.validateField(input));
        });
    }

    generateSummary() {
        const resumoContainer = document.getElementById('resumo-dados');
        const formData = new FormData(this.form);
        
        let html = '<div class="resumo-grid">';
        
        // Basic data
        html += `
            <div class="resumo-item">
                <span class="resumo-label">Companhia:</span>
                <span class="resumo-value">${formData.get('cia') || '-'}</span>
            </div>
            <div class="resumo-item">
                <span class="resumo-label">Método:</span>
                <span class="resumo-value">${this.getMethodLabel(formData.get('metodo'))}</span>
            </div>
            <div class="resumo-item">
                <span class="resumo-label">Periodicidade:</span>
                <span class="resumo-value">${this.getPeriodicityLabelForSummary(formData.get('periodicidade'))}</span>
            </div>
            <div class="resumo-item">
                <span class="resumo-label">Ano:</span>
                <span class="resumo-value">${formData.get('ano_meta') || '-'}</span>
            </div>
            <div class="resumo-item">
                <span class="resumo-label">Data de Atualização:</span>
                <span class="resumo-value">${this.formatDate(formData.get('data_atualizacao'))}</span>
            </div>
        `;

        // Values summary with detailed periods
        const periodicidade = formData.get('periodicidade');
        const metodo = formData.get('metodo');
        let total = 0;

        if (periodicidade) {
            html += '<div class="resumo-item resumo-detalhes"><span class="resumo-label">Detalhes por Período:</span><div class="resumo-periodos">';
            
            const numLinhas = CONFIG.linhasPorPeriodicidade[periodicidade];
            for (let i = 1; i <= numLinhas; i++) {
                const valor = parseFloat(formData.get(`${periodicidade}_valor_${i}`) || formData.get(`${periodicidade}_share_${i}`) || 0);
                const mes = formData.get(`${periodicidade}_mes_${i}`);
                const mesNome = mes ? CONFIG.meses[parseInt(mes) - 1] : 'Não selecionado';
                
                total += valor;
                
                const periodoEspecifico = this.getPeriodSpecificLabel(periodicidade, i);
                const valorFormatado = metodo === 'share' ? Utils.formatPercentage(valor) : Utils.formatCurrency(valor);
                
                html += `
                    <div class="periodo-detalhe">
                        <span class="periodo-nome">${periodoEspecifico}</span>
                        <span class="periodo-mes">${mesNome}</span>
                        <span class="periodo-valor">${valorFormatado}</span>
                    </div>
                `;
            }
            
            html += '</div></div>';
        }

        html += `
            <div class="resumo-item resumo-total">
                <span class="resumo-label">Total:</span>
                <span class="resumo-value">${metodo === 'share' ? Utils.formatPercentage(total) : Utils.formatCurrency(total)}</span>
            </div>
        `;

        html += '</div>';
        resumoContainer.innerHTML = html;
    }

    getMethodLabel(method) {
        const labels = {
            'venda': 'Venda (R$)',
            'embarque': 'Embarque (R$)',
            'share': 'Share (%)'
        };
        return labels[method] || method;
    }
    getPeriodoLabel(periodicidade, numero, mesSelecionado) {
        const mesIndex = parseInt(mesSelecionado) - 1; // 0-based
        let label = `Período ${numero}`;

        switch (periodicidade) {
            case 'bimestral':
                const bimestre = Math.floor(mesIndex / 2) + 1;
                label = `${bimestre}° Bimestre`;
                break;
            case 'trimestral':
                const trimestre = Math.floor(mesIndex / 3) + 1;
                label = `${trimestre}° Trimestre`;
                break;
            case 'quadrimestral':
                const quadrimestre = Math.floor(mesIndex / 4) + 1;
                label = `${quadrimestre}° Quadrimestre`;
                break;
            case 'semestral':
                const semestre = Math.floor(mesIndex / 6) + 1;
                label = `${semestre}° Semestre`;
                break;
            case 'anual':
                label = `Ano Completo`;
                break;
            case 'mensal':
                label = `Mês ${numero}`;
                break;
        }
        return label;
    }

    getPeriodicityLabelForSummary(periodicity) {
        // Retorna o label da periodicidade para o resumo
        const labels = {
            'mensal': 'Mensal',
            'bimestral': 'Bimestral', 
            'trimestral': 'Trimestral',
            'quadrimestral': 'Quadrimestral',
            'semestral': 'Semestral',
            'anual': 'Anual'
        };
        return labels[periodicity] || periodicity;
    }

    getPeriodSpecificLabel(periodicity, periodNumber) {
        // Gera labels específicos como "1° Bimestre", "2° Trimestre", etc.
        const ordinals = ['1°', '2°', '3°', '4°', '5°', '6°', '7°', '8°', '9°', '10°', '11°', '12°'];
        const periodTypes = {
            'mensal': 'Mês',
            'bimestral': 'Bimestre',
            'trimestral': 'Trimestre',
            'quadrimestral': 'Quadrimestre',
            'semestral': 'Semestre',
            'anual': 'Ano'
        };
        
        const ordinal = ordinals[periodNumber - 1] || `${periodNumber}°`;
        const periodType = periodTypes[periodicity] || periodicity;
        
        return `${ordinal} ${periodType}`;
    }

    formatDate(dateString) {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('pt-BR');
    }

    saveFormData() {
        const formData = new FormData(this.form);
        const data = {};
        for (let [key, value] of formData.entries()) {
            data[key] = value;
        }
        localStorage.setItem('formData', JSON.stringify(data));
    }

    loadFormData() {
        const savedData = localStorage.getItem('formData');
        if (savedData) {
            const data = JSON.parse(savedData);
            Object.keys(data).forEach(key => {
                const field = this.form.querySelector(`[name="${key}"]`);
                if (field) {
                    field.value = data[key];
                }
            });
        }
    }

    async submitForm() {
        if (AppState.isSubmitting) return;

        AppState.setState({ isSubmitting: true });
        
        // Show loading
        this.showLoading();

        try {
            // Coleta todos os dados do formulário
            const formData = new FormData(this.form);
            const data = {};
            
            // Converte FormData para objeto
            for (let [key, value] of formData.entries()) {
                data[key] = value;
            }

            // Envia dados para a API
            const response = await fetch('http://localhost:5001/api/save-meta', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok && result.status === 'success') {
                // Clear saved data
                localStorage.removeItem('formData');

                // Show success
                this.showSuccessModal();
                
                Utils.showToast('Meta salva com sucesso no banco de dados!', 'success');
                
                // Log dos dados salvos
                console.log('Meta salva:', result.data);
            } else {
                throw new Error(result.message || 'Erro ao salvar meta');
            }

        } catch (error) {
            console.error('Erro ao salvar meta:', error);
            Utils.showToast(`Erro ao salvar meta: ${error.message}`, 'error');
        } finally {
            AppState.setState({ isSubmitting: false });
            this.hideLoading();
        }
    }

    showLoading() {
        const overlay = document.getElementById('loading-overlay');
        overlay.classList.add('active');
    }

    hideLoading() {
        const overlay = document.getElementById('loading-overlay');
        overlay.classList.remove('active');
    }

    showSuccessModal() {
        const modal = document.getElementById('success-modal');
        modal.classList.add('active');
    }
}

// === FUNÇÕES GLOBAIS ===
window.scrollToForm = function() {
    Utils.smoothScroll('#atualizacao');
};

window.closeModal = function() {
    const modal = document.getElementById('success-modal');
    modal.classList.remove('active');
    
    // Reset form
    document.getElementById('form-metas').reset();
    
    // Go back to first step
    if (window.formManager) {
        window.formManager.showStep(1);
    }
};

window.removeLinha = function(button) {
    const linha = button.closest('.linha-valor');
    linha.style.animation = 'slideOutRight 0.3s ease-out';
    setTimeout(() => {
        linha.remove();
    }, 300);
};

// === BACK TO TOP ===
class BackToTop {
    constructor() {
        this.button = document.querySelector('.back-to-top');
        if (this.button) {
            this.init();
        }
    }

    init() {
        window.addEventListener('scroll', Utils.debounce(() => {
            if (window.scrollY > 300) {
                this.button.classList.add('visible');
            } else {
                this.button.classList.remove('visible');
            }
        }, 100));

        this.button.addEventListener('click', () => {
            Utils.smoothScroll('body');
        });
    }
}

// === INICIALIZAÇÃO ===
document.addEventListener('DOMContentLoaded', () => {
    // Initialize managers
    window.headerManager = new HeaderManager();
    window.formManager = new FormManager();
    window.backToTop = new BackToTop();

    // Add toast styles
    const toastStyles = `
        <style>
            .toast {
                position: fixed;
                top: 20px;
                right: 20px;
                background: white;
                border-radius: 12px;
                box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
                padding: 16px 20px;
                z-index: 10000;
                transform: translateX(100%);
                opacity: 0;
                transition: all 0.3s ease-out;
                max-width: 400px;
            }
            
            .toast.show {
                transform: translateX(0);
                opacity: 1;
            }
            
            .toast-content {
                display: flex;
                align-items: center;
                gap: 12px;
            }
            
            .toast-success { border-left: 4px solid var(--success-500); }
            .toast-error { border-left: 4px solid var(--error-500); }
            .toast-info { border-left: 4px solid var(--primary-500); }
            
            .toast-success i { color: var(--success-500); }
            .toast-error i { color: var(--error-500); }
            .toast-info i { color: var(--primary-500); }
            
            @media (max-width: 768px) {
                .toast {
                    top: 10px;
                    right: 10px;
                    left: 10px;
                    max-width: none;
                }
            }
        </style>
    `;
    document.head.insertAdjacentHTML('beforeend', toastStyles);

    // Hide loading overlay
    setTimeout(() => {
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) {
            loadingOverlay.style.display = 'none';
        }
    }, 1000);

    // Add keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 'Enter':
                    if (window.formManager && window.formManager.currentStep < window.formManager.totalSteps) {
                        e.preventDefault();
                        window.formManager.nextStep();
                    }
                    break;
            }
        }
    });

    // Performance monitoring
    if ('performance' in window) {
        window.addEventListener('load', () => {
            setTimeout(() => {
                const perfData = performance.getEntriesByType('navigation')[0];
                console.log(`Page loaded in ${Math.round(perfData.loadEventEnd - perfData.fetchStart)}ms`);
            }, 0);
        });
    }
});

// === SERVICE WORKER (opcional) ===
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}

