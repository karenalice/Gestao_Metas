// === CONFIGURAÇÕES GLOBAIS ===
/**
 * ========================================
 * SISTEMA DE GESTÃO DE METAS INTERNACIONAIS
 * ========================================
 * 
 * Arquivo principal JavaScript responsável por toda a lógica do sistema
 * de cadastro e gestão de metas internacionais.
 * 
 * FUNCIONALIDADES PRINCIPAIS:
 * - Formulário multi-etapas com validação em tempo real
 * - Cálculo automático de períodos baseado na periodicidade
 * - Geração dinâmica de campos conforme seleção do usuário
 * - Resumo de confirmação com formatação adequada
 * - Interface responsiva e acessível
 * 
 * ESTRUTURA DO ARQUIVO:
 * 1. Configurações globais (CONFIG)
 * 2. Utilitários gerais (Utils)
 * 3. Gerenciador de formulário (FormManager)
 * 4. Inicialização e eventos
 * 
 * DEPENDÊNCIAS:
 * - Font Awesome (ícones)
 * - Google Fonts (tipografia)
 * - CSS modular personalizado
 */

// ========================================
// CONFIGURAÇÕES GLOBAIS
// ========================================

/**
 * Objeto de configuração principal do sistema
 * Centraliza todas as constantes e configurações utilizadas
 */
const CONFIG = {
    // Lista de meses em português para seletores
    meses: [
        "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ],
    
    // Número de linhas/períodos por tipo de periodicidade
    linhasPorPeriodicidade: {
        mensal: 1,      // 1 mês por vez
        bimestral: 2,   // 2 meses (6 bimestres no ano)
        trimestral: 3,  // 3 meses (4 trimestres no ano)
        quadrimestral: 4, // 4 meses (3 quadrimestres no ano)
        semestral: 6,   // 6 meses (2 semestres no ano)
        anual: 12       // 12 meses (1 ano completo)
    },
    
    // Configurações de animação e timing
    animationDuration: 300,  // Duração padrão das animações em ms
    debounceDelay: 500       // Delay para debounce em validações
};

// ========================================
// UTILITÁRIOS GERAIS
// ========================================

/**
 * Objeto contendo funções utilitárias reutilizáveis
 * Centraliza funcionalidades comuns utilizadas em todo o sistema
 */
const Utils = {
    /**
     * Implementa debounce para otimizar performance em eventos frequentes
     * Evita execução excessiva de funções em eventos como input, scroll, resize
     * 
     * @param {Function} func - Função a ser executada com debounce
     * @param {number} wait - Tempo de espera em milissegundos
     * @returns {Function} Função com debounce aplicado
     */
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

    /**
     * Formata valores numéricos como moeda brasileira (BRL)
     * Utiliza a API Intl.NumberFormat para formatação localizada
     * 
     * @param {number} value - Valor numérico a ser formatado
     * @returns {string} Valor formatado como moeda (ex: "R$ 1.234,56")
     */
    formatCurrency: (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    },

    /**
     * Formata valores numéricos como porcentagem brasileira
     * Converte valor decimal para porcentagem com 2 casas decimais
     * 
     * @param {number} value - Valor numérico (ex: 15 para 15%)
     * @returns {string} Valor formatado como porcentagem (ex: "15,00%")
     */
    formatPercentage: (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'percent',
            minimumFractionDigits: 2
        }).format(value / 100);
    },

    /**
     * Valida formato de endereço de email
     * Utiliza regex para verificar estrutura básica do email
     * 
     * @param {string} email - Endereço de email a ser validado
     * @returns {boolean} true se o email for válido, false caso contrário
     */
    isValidEmail: (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    /**
     * Implementa scroll suave para elementos da página
     * Utiliza requestAnimationFrame para animação fluida
     * 
     * @param {string} target - Seletor CSS do elemento de destino
     * @param {number} duration - Duração da animação em milissegundos (padrão: 800ms)
     */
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

        // Função de easing para suavizar a animação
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
        
        // Reset completo do formulário para garantir campos limpos
        this.resetFormCompletely();
        
        // Initialize first step
        this.showStep(1);
    }

    /**
     * Reset completo do formulário - limpa todos os campos e volta ao estado inicial
     */
    resetFormCompletely() {
        // Limpar todos os inputs de texto, number, date, email, etc.
        const inputs = this.form.querySelectorAll('input[type="text"], input[type="number"], input[type="date"], input[type="email"]');
        inputs.forEach(input => {
            input.value = '';
            input.classList.remove('valid', 'invalid');
        });

        // Resetar todos os selects para primeira opção
        const selects = this.form.querySelectorAll('select');
        selects.forEach(select => {
            select.selectedIndex = 0;
            select.classList.remove('valid', 'invalid');
        });

        // Limpar todas as textareas
        const textareas = this.form.querySelectorAll('textarea');
        textareas.forEach(textarea => {
            textarea.value = '';
            textarea.classList.remove('valid', 'invalid');
        });

        // Limpar mensagens de feedback
        const feedbacks = this.form.querySelectorAll('.input-feedback');
        feedbacks.forEach(feedback => {
            feedback.textContent = '';
            feedback.className = 'input-feedback';
        });

        // Resetar step para o primeiro
        this.currentStep = 1;

        // Limpar localStorage se existir
        localStorage.removeItem('formData');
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

        metodoSelect.addEventListener('change', () => {
            this.renderValores();
        });
        periodicidadeSelect.addEventListener('change', () => this.renderValores());
    }

    /**
     * Limpa os campos de mês a mês
     */
    clearMesAMesFields() {
        const containerValores = document.getElementById('container-valores');
        const inputs = containerValores.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            if (input.type === 'select-one') {
                input.selectedIndex = 0;
            } else {
                input.value = '';
            }
        });
    }

    /**
     * Atualiza os campos de período total baseado no método selecionado
     */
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
        let fields;
        let isValid = true;

        // For step 2 (values), validate only month-by-month fields
        if (this.currentStep === 2) {
            const containerValores = document.getElementById('container-valores');
            fields = containerValores.querySelectorAll('input[required], select[required]');
        } else {
            // For other steps, validate all required fields
            fields = currentStepElement.querySelectorAll('input[required], select[required]');
        }

        fields.forEach(field => {
            // Only validate visible fields
            if (field.offsetParent !== null && !this.validateField(field)) {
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

            // Configure observation field
            const campoObservacao = node.querySelector('.campo-observacao');
            campoObservacao.name = `${periodicidade}_observacao_${i}`;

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

            // Add auto-calculation for validation
            const valueInput = metodo === 'share' ? inputShare : inputValor;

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

        // Values summary - calculate total from month-by-month entries
        const periodicidade = formData.get('periodicidade');
        const metodo = formData.get('metodo');
        let total = 0;

        // For month-by-month entry
        if (periodicidade) {
            const numLinhas = CONFIG.linhasPorPeriodicidade[periodicidade];
            for (let i = 1; i <= numLinhas; i++) {
                const valor = parseFloat(formData.get(`${periodicidade}_valor_${i}`) || formData.get(`${periodicidade}_share_${i}`) || 0);
                total += valor;
            }
        }

        // Display only the total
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

    calculatePeriodFromMonth(periodicity, monthNumber) {
        // Retorna apenas o tipo de período sem numeração
        const periodTypes = {
            'mensal': 'Mês',
            'bimestral': 'Bimestre',
            'trimestral': 'Trimestre',
            'quadrimestral': 'Quadrimestre',
            'semestral': 'Semestre',
            'anual': 'Ano Completo'
        };

        return periodTypes[periodicity] || periodicity;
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

    /**
     * Coleta todos os dados do formulário para envio ao backend
     * @returns {Object} Dados formatados para a API
     */
    collectFormData() {
        // Dados básicos do formulário
        const companhia = document.getElementById('cia').value;
        const metodoMedicao = document.getElementById('metodo').value;
        const periodicidade = document.getElementById('periodicidade').value;
        const anoMeta = parseInt(document.getElementById('ano-meta').value);
        const dataAtualizacao = document.getElementById('data-atualizacao').value;
        
        // Coletar valores dos períodos
        const valores = [];
        const containerValores = document.getElementById('container-valores');
        const linhasValores = containerValores.querySelectorAll('.linha-valor');
        
        linhasValores.forEach(linha => {
            const mesSelect = linha.querySelector('select');
            const valorInput = linha.querySelector('input[name*="valor"]');
            const shareInput = linha.querySelector('input[name*="share"]');
            const observacaoInput = linha.querySelector('textarea');
            
            // Determinar qual campo usar baseado no método
            const inputAtivo = metodoMedicao === 'share' ? shareInput : valorInput;
            
            if (mesSelect && inputAtivo && mesSelect.value && inputAtivo.value) {
                valores.push({
                    mes: mesSelect.value, // Já está no formato "01", "02", etc.
                    valor: parseFloat(inputAtivo.value.replace(/[^\d,.-]/g, '').replace(',', '.')),
                    observacao: observacaoInput ? observacaoInput.value : ''
                });
            }
        });
        
        return {
            companhia,
            metodo_medicao: metodoMedicao,
            periodicidade,
            ano_meta: anoMeta,
            data_atualizacao: dataAtualizacao,
            valores
        };
    }

    /**
     * Envia dados para o backend Flask com feedback detalhado
     * @param {Object} data Dados do formulário
     */
    async sendToBackend(data) {
        // Atualizar status visual
        this.updateSaveStatus('🔄 Conectando ao banco de dados...');
        
        let response;
        let url = 'http://localhost:5000/api/metas';
        let usedFallback = false;
        
        try {
            console.log('🔄 Tentando conectar ao PostgreSQL...');
            this.updateSaveStatus('🔄 Testando conexão PostgreSQL...');
            
            response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(data),
                mode: 'cors'
            });
            
            // Se deu erro 500, tentar fallback
            if (response.status === 500) {
                console.log('❌ PostgreSQL falhou, usando sistema de fallback...');
                this.updateSaveStatus('⚠️ PostgreSQL indisponível, usando backup...');
                
                url = 'http://localhost:5000/api/fallback/metas';
                usedFallback = true;
                
                response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(data)
                });
            } else {
                console.log('✅ Conexão PostgreSQL bem-sucedida!');
                this.updateSaveStatus('✅ Conexão PostgreSQL bem-sucedida!');
            }
            
        } catch (error) {
            console.log('❌ Erro na conexão PostgreSQL, usando fallback...', error);
            this.updateSaveStatus('❌ Erro de conexão, usando sistema backup...');
            
            url = 'http://localhost:5000/api/fallback/metas';
            usedFallback = true;
            
            response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(data),
                mode: 'cors'
            });
        }
        
        // Atualizar status de salvamento
        if (usedFallback) {
            this.updateSaveStatus('💾 Salvando dados em arquivo JSON...');
        } else {
            this.updateSaveStatus('💾 Salvando dados no PostgreSQL...');
        }
        
        if (!response.ok) {
            const errorData = await response.json();
            this.updateSaveStatus(`❌ Erro: ${errorData.message || 'Falha ao salvar'}`);
            throw new Error(errorData.message || 'Erro ao salvar meta');
        }
        
        const result = await response.json();
        
        // Status final de sucesso
        if (usedFallback) {
            this.updateSaveStatus('✅ Dados salvos em arquivo JSON com sucesso!');
            console.log('✅ Meta salva em arquivo JSON (PostgreSQL indisponível)');
        } else {
            this.updateSaveStatus('✅ Dados salvos no PostgreSQL com sucesso!');
            console.log('✅ Meta salva no PostgreSQL com sucesso!');
        }
        
        return result;
    }

    /**
     * Atualiza o status visual durante o salvamento
     * @param {string} message Mensagem de status
     */
    updateSaveStatus(message) {
        const statusElement = document.getElementById('save-status');
        if (statusElement) {
            statusElement.textContent = message;
            statusElement.style.display = 'block';
        }
        console.log(message);
    }

    async submitForm() {
        if (AppState.isSubmitting) return;

        AppState.setState({ isSubmitting: true });
        
        // Show loading
        this.showLoading();

        try {
            // Coletar dados do formulário
            const formData = this.collectFormData();
            
            // Validar se há valores para enviar
            if (!formData.valores || formData.valores.length === 0) {
                throw new Error('Pelo menos um período com valor deve ser preenchido');
            }
            
            console.log('Enviando dados para o backend:', formData);
            
            // Enviar para o backend
            const result = await this.sendToBackend(formData);
            
            console.log('Resposta do backend:', result);

            // Clear saved data
            localStorage.removeItem('formData');

            // Show options modal instead of success modal
            this.showOptionsModal();
            
            Utils.showToast(`Meta salva com sucesso! ${result.data.total_registros} registro(s) processado(s).`, 'success');

        } catch (error) {
            console.error('Erro ao processar meta:', error);
            Utils.showToast(`Erro ao salvar meta: ${error.message}`, 'error');
        } finally {
            AppState.setState({ isSubmitting: false });
            this.hideLoading();
        }
    }

    /**
     * Mostra o modal de opções após salvar
     */
    showOptionsModal() {
        const modal = document.getElementById('modal-opcoes');
        const btnNovaAtualizacao = document.getElementById('btn-nova-atualizacao');
        const btnVoltarHome = document.getElementById('btn-voltar-home');

        // Mostrar modal
        modal.style.display = 'flex';

        // Event listeners para os botões
        btnNovaAtualizacao.onclick = () => {
            modal.style.display = 'none';
            this.resetFormCompletely();
            this.showStep(1);
            Utils.showToast('Formulário resetado para nova atualização', 'info');
        };

        btnVoltarHome.onclick = () => {
            modal.style.display = 'none';
            // Scroll para o topo da página (home)
            window.scrollTo({ top: 0, behavior: 'smooth' });
            // Fechar o formulário
            const formSection = document.querySelector('.form-section');
            if (formSection) {
                formSection.style.display = 'none';
            }
            Utils.showToast('Voltando para a página inicial', 'info');
        };

        // Fechar modal clicando fora
        modal.onclick = (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        };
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

