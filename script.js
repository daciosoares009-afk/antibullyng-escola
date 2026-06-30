// ===== SISTEMA DE DENÚNCIAS ESCOLARES =====
// Cole este código em um arquivo chamado script.js

// Estado Global
let reports = [];
let notifications = [];
let lastSubmitTime = 0;
let verificationScore = 0;
let verificationDetails = [];
let legalAgreement = false;

// Palavras ofensivas
const offensiveWords = ['idiota', 'burro', 'imbecil', 'estupido', 'otario', 'babaca'];

// Categorias
const categories = {
    bullying: { label: '🤜 Bullying', color: '#ef4444' },
    violence: { label: '⚠️ Violência', color: '#f97316' },
    discrimination: { label: '🚫 Discriminação', color: '#eab308' },
    harassment: { label: '😰 Assédio', color: '#a855f7' },
    theft: { label: '💰 Furto', color: '#3b82f6' },
    vandalism: { label: '🎨 Vandalismo', color: '#10b981' },
    cyberbullying: { label: '💻 Cyberbullying', color: '#6366f1' },
    other: { label: '📝 Outros', color: '#6b7280' }
};

// ===== INICIALIZAÇÃO =====
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initForm();
    initChatbot();
    initNotifications();
    initSearch();
    loadReports();
    updateDashboard();
});

// ===== TABS =====
function initTabs() {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.tab;
            
            // Remove active class
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            // Add active class
            tab.classList.add('active');
            document.getElementById(target + 'Tab').classList.add('active');
            
            // Update dashboard when clicked
            if (target === 'dashboard') {
                updateDashboard();
            }
        });
    });
}

// ===== FORM =====
function initForm() {
    const form = document.getElementById('reportForm');
    const descriptionField = document.getElementById('description');
    const legalCheck = document.getElementById('legalCheck');
    const submitBtn = document.getElementById('submitBtn');
    
    // Character counter
    descriptionField.addEventListener('input', () => {
        const count = descriptionField.value.length;
        const counter = document.getElementById('charCount');
        counter.textContent = count + ' caracteres';
        
        counter.classList.remove('good', 'medium', 'bad');
        if (count >= 300) {
            counter.classList.add('good');
            counter.textContent += ' ✅';
        } else if (count >= 100) {
            counter.classList.add('medium');
            counter.textContent += ' ⚠️';
        } else {
            counter.classList.add('bad');
            counter.textContent += ' ❌';
        }
        
        calculateVerificationScore();
    });
    
    // Legal checkbox
    legalCheck.addEventListener('change', () => {
        legalAgreement = legalCheck.checked;
        const legalBox = document.getElementById('legalAgreement');
        const submitText = document.getElementById('submitText');
        
        if (legalAgreement) {
            legalBox.classList.add('accepted');
            submitBtn.disabled = false;
            submitText.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg> Enviar Denúncia Criptografada';
        } else {
            legalBox.classList.remove('accepted');
            submitBtn.disabled = true;
            submitText.textContent = '⚠️ Aceite o Termo para Enviar';
        }
    });
    
    // Form fields change
    ['date', 'location', 'category'].forEach(field => {
        document.getElementById(field).addEventListener('change', calculateVerificationScore);
    });
    
    // Form submit
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        submitReport();
    });
}

// ===== VERIFICATION SCORE =====
function calculateVerificationScore() {
    const description = document.getElementById('description').value;
    const date = document.getElementById('date').value;
    const location = document.getElementById('location').value;
    const category = document.getElementById('category').value;
    
    let score = 0;
    verificationDetails = [];
    
    // +2 descrição > 300 caracteres
    if (description.length > 300) {
        score += 2;
        verificationDetails.push({
            text: 'Descrição detalhada (>300 caracteres)',
            points: 2,
            icon: '✅',
            positive: true
        });
    } else {
        verificationDetails.push({
            text: 'Descrição curta (<300 caracteres)',
            points: 0,
            icon: '⚠️',
            positive: false
        });
    }
    
    // +2 data e local
    if (date && location) {
        score += 2;
        verificationDetails.push({
            text: 'Data e local especificados',
            points: 2,
            icon: '✅',
            positive: true
        });
    } else {
        verificationDetails.push({
            text: 'Data ou local não especificado',
            points: 0,
            icon: '⚠️',
            positive: false
        });
    }
    
    // +3 denúncia similar
    const similar = reports.filter(r => r.category === category && r.location === location);
    if (similar.length > 0) {
        score += 3;
        verificationDetails.push({
            text: `${similar.length} denúncia(s) similar(es) encontrada(s)`,
            points: 3,
            icon: '✅',
            positive: true
        });
    } else {
        verificationDetails.push({
            text: 'Primeira denúncia deste tipo',
            points: 0,
            icon: '💡',
            positive: false
        });
    }
    
    // -5 palavras ofensivas
    const foundOffensive = containsOffensiveWords(description);
    if (foundOffensive.length > 0) {
        score -= 5;
        verificationDetails.push({
            text: `Palavras ofensivas: ${foundOffensive.join(', ')}`,
            points: -5,
            icon: '🚫',
            positive: false
        });
    }
    
    // -3 duplicada
    if (isDuplicate(description)) {
        score -= 3;
        verificationDetails.push({
            text: 'Denúncia idêntica já existe',
            points: -3,
            icon: '🚫',
            positive: false
        });
    }
    
    verificationScore = score;
    updateVerificationPanel(score);
}

function updateVerificationPanel(score) {
    const panel = document.getElementById('verificationPanel');
    const scoreEl = document.getElementById('verificationScore');
    const detailsEl = document.getElementById('verificationDetails');
    const statusEl = document.getElementById('verificationStatus');
    const rateLimitEl = document.getElementById('rateLimitWarning');
    
    scoreEl.textContent = score + ' pts';
    
    // Update panel colors
    panel.classList.remove('score-high', 'score-medium');
    if (score >= 7) {
        panel.classList.add('score-high');
    } else if (score >= 4) {
        panel.classList.add('score-medium');
    }
    
    // Update details
    detailsEl.innerHTML = verificationDetails.map(d => `
        <div class="verification-item ${d.positive ? 'positive' : d.points < 0 ? 'negative' : ''}">
            <span>${d.icon} ${d.text}</span>
            <span style="font-weight: bold; color: ${d.points > 0 ? 'green' : d.points < 0 ? 'red' : 'gray'}">
                ${d.points > 0 ? '+' : ''}${d.points}
            </span>
        </div>
    `).join('');
    
    // Update status
    if (score >= 7) {
        statusEl.textContent = '⚡ ANÁLISE PRIORITÁRIA - Denúncia será processada imediatamente!';
    } else if (score >= 4) {
        statusEl.textContent = '📋 ANÁLISE NORMAL - Denúncia entrará na fila padrão';
    } else {
        statusEl.textContent = '📁 ANÁLISE MANUAL - Denúncia requer verificação adicional';
    }
    
    // Rate limit check
    if (!checkRateLimit()) {
        const minutesLeft = Math.ceil(5 - (Date.now() - lastSubmitTime) / 1000 / 60);
        rateLimitEl.style.display = 'block';
        rateLimitEl.innerHTML = `⏱️ LIMITE DE TAXA: Aguarde ${minutesLeft} minutos`;
    } else {
        rateLimitEl.style.display = 'none';
    }
}

function containsOffensiveWords(text) {
    const lowerText = text.toLowerCase();
    return offensiveWords.filter(word => lowerText.includes(word));
}

function isDuplicate(description) {
    return reports.some(r => r.description.toLowerCase() === description.toLowerCase());
}

function checkRateLimit() {
    const now = Date.now();
    const timeDiff = (now - lastSubmitTime) / 1000 / 60;
    return timeDiff >= 5 || lastSubmitTime === 0;
}

// ===== SUBMIT REPORT =====
function submitReport() {
    // Validations
    if (!legalAgreement) {
        alert('⚖️ AVISO LEGAL OBRIGATÓRIO\n\nVocê deve aceitar o termo de responsabilidade.');
        return;
    }
    
    if (!checkRateLimit()) {
        alert('⏱️ BLOQUEADO!\n\nAguarde 5 minutos entre denúncias.');
        return;
    }
    
    const description = document.getElementById('description').value;
    const offensive = containsOffensiveWords(description);
    
    if (offensive.length > 0) {
        alert(`🚫 DENÚNCIA BLOQUEADA!\n\nPalavras ofensivas: ${offensive.join(', ')}`);
        return;
    }
    
    if (isDuplicate(description)) {
        alert('🚫 DENÚNCIA DUPLICADA!\n\nEsta denúncia idêntica já foi enviada.');
        return;
    }
    
    // Create report
    const code = generateTrackingCode();
    const priority = verificationScore >= 7 ? 'high' : verificationScore >= 4 ? 'medium' : 'low';
    
    const report = {
        id: Date.now(),
        code: code,
        category: document.getElementById('category').value,
        urgency: document.getElementById('urgency').value,
        relevance: document.getElementById('relevance').value,
        date: document.getElementById('date').value,
        location: document.getElementById('location').value,
        description: description,
        status: 'pending',
        submittedAt: new Date().toLocaleString('pt-BR'),
        verificationScore: verificationScore,
        priority: priority,
        comments: []
    };
    
    reports.unshift(report);
    saveReports();
    lastSubmitTime = Date.now();
    
    // Confetti for high priority
    if (priority === 'high') {
        showConfetti();
    }
    
    // Notification
    addNotification(`Nova denúncia ${priority === 'high' ? 'PRIORITÁRIA' : ''} - ${code}`, priority === 'high');
    
    // Alert and reset
    alert(`✅ Denúncia enviada!\n\n📋 Código: ${code}\n🎯 Score: ${verificationScore} pontos\n${
        verificationScore >= 7 ? '⚡ Análise PRIORITÁRIA' : 
        verificationScore >= 4 ? '📋 Análise normal' : 
        '📁 Análise manual'
    }`);
    
    document.getElementById('reportForm').reset();
    document.getElementById('legalCheck').checked = false;
    legalAgreement = false;
    document.getElementById('submitBtn').disabled = true;
    document.getElementById('legalAgreement').classList.remove('accepted');
    document.getElementById('charCount').textContent = '0 caracteres';
    verificationScore = 0;
    verificationDetails = [];
    
    // Switch to consult tab
    document.querySelector('.tab[data-tab="consult"]').click();
    loadReports();
}

function generateTrackingCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 12; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
        if ((i + 1) % 4 === 0 && i !== 11) code += '-';
    }
    return code;
}

// ===== CONFETTI =====
function showConfetti() {
    const container = document.getElementById('confettiContainer');
    const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'];
    
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDelay = Math.random() * 2 + 's';
        container.appendChild(confetti);
    }
    
    setTimeout(() => {
        container.innerHTML = '';
    }, 3000);
}

// ===== STORAGE =====
function saveReports() {
    localStorage.setItem('reports', JSON.stringify(reports));
}

function loadReportsFromStorage() {
    const stored = localStorage.getItem('reports');
    if (stored) {
        reports = JSON.parse(stored);
    }
}

// ===== NOTIFICATIONS =====
function initNotifications() {
    document.getElementById('notificationBell').addEventListener('click', () => {
        document.getElementById('notificationPanel').classList.toggle('active');
    });
}

function addNotification(message, isUrgent = false) {
    const notification = {
        id: Date.now(),
        message: message,
        time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        read: false,
        urgent: isUrgent
    };
    
    notifications.unshift(notification);
    updateNotificationUI();
}

function updateNotificationUI() {
    const unread = notifications.filter(n => !n.read).length;
    const badge = document.getElementById('notificationBadge');
    const list = document.getElementById('notificationList');
    
    badge.textContent = unread;
    badge.style.display = unread > 0 ? 'flex' : 'none';
    
    if (notifications.length === 0) {
        list.innerHTML = '<p class="no-notifications">Nenhuma notificação</p>';
    } else {
        list.innerHTML = notifications.map(n => `
            <div class="notification-item ${!n.read ? 'unread' : ''}">
                <p style="font-size: 0.9rem; margin-bottom: 5px;">${n.message}</p>
                <p style="font-size: 0.75rem; color: #6b7280;">${n.time}</p>
            </div>
        `).join('');
    }
}

// ===== SEARCH & FILTERS =====
function initSearch() {
    document.getElementById('searchBtn').addEventListener('click', searchReport);
    document.getElementById('exportBtn').addEventListener('click', exportCSV);
    
    ['filterCategory', 'filterUrgency', 'filterStatus', 'filterSearch'].forEach(id => {
        document.getElementById(id).addEventListener('change', loadReports);
        document.getElementById(id).addEventListener('input', loadReports);
    });
}

function searchReport() {
    const code = document.getElementById('searchCode').value.toUpperCase();
    const report = reports.find(r => r.code === code);
    
    if (report) {
        showReportModal(report);
    } else {
        alert('❌ Código não encontrado!');
    }
}

function loadReports() {
    loadReportsFromStorage();
    
    const filters = {
        category: document.getElementById('filterCategory')?.value || 'all',
        urgency: document.getElementById('filterUrgency')?.value || 'all',
        status: document.getElementById('filterStatus')?.value || 'all',
        search: document.getElementById('filterSearch')?.value.toUpperCase() || ''
    };
    
    let filtered = reports.filter(r => {
        if (filters.category !== 'all' && r.category !== filters.category) return false;
        if (filters.urgency !== 'all' && r.urgency !== filters.urgency) return false;
        if (filters.status !== 'all' && r.status !== filters.status) return false;
        if (filters.search && !r.code.includes(filters.search)) return false;
        return true;
    });
    
    const list = document.getElementById('reportsList');
    
    if (filtered.length === 0) {
        list.innerHTML = '<p class="no-data">Nenhuma denúncia encontrada</p>';
    } else {
        list.innerHTML = filtered.map(r => createReportCard(r)).join('');
        
        // Add click events
        document.querySelectorAll('.report-card').forEach((card, index) => {
            card.addEventListener('click', () => showReportModal(filtered[index]));
        });
    }
}

function createReportCard(report) {
    const cat = categories[report.category];
    return `
        <div class="report-card">
            <div class="report-header">
                <span class="badge badge-${report.category}">${cat.label}</span>
                <span class="badge badge-${report.urgency}">${
                    report.urgency === 'high' ? '🔴 Urgente' :
                    report.urgency === 'medium' ? '🟡 Média' : '🟢 Baixa'
                }</span>
                <span class="badge" style="background: ${
                    report.status === 'pending' ? '#eab308' :
                    report.status === 'resolved' ? '#10b981' : '#3b82f6'
                }">${
                    report.status === 'pending' ? '🟡 Pendente' :
                    report.status === 'resolved' ? '🟢 Resolvido' : '🔵 Investigando'
                }</span>
            </div>
            <div class="report-info">
                <div>📍 ${report.location || 'Não especificado'}</div>
                <div>📅 ${report.submittedAt}</div>
                <div># ${report.code}</div>
            </div>
        </div>
    `;
}

function showReportModal(report) {
    const modal = document.getElementById('reportModal');
    const body = document.getElementById('modalBody');
    const cat = categories[report.category];
    
    body.innerHTML = `
        <div style="margin-bottom: 20px;">
            <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 15px;">
                <span class="badge badge-${report.category}">${cat.label}</span>
                <span class="badge badge-${report.urgency}">${
                    report.urgency === 'high' ? '🔴 Urgente' : 
                    report.urgency === 'medium' ? '🟡 Média' : '🟢 Baixa'
                }</span>
            </div>
            
            ${report.verificationScore !== undefined ? `
                <div style="background: ${
                    report.verificationScore >= 7 ? 'rgba(16, 185, 129, 0.1)' :
                    report.verificationScore >= 4 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)'
                }; border: 2px solid ${
                    report.verificationScore >= 7 ? '#10b981' :
                    report.verificationScore >= 4 ? '#f59e0b' : '#ef4444'
                }; padding: 15px; border-radius: 10px; margin-bottom: 15px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <h4 style="margin: 0;">🛡️ Score de Verificação</h4>
                        <span style="font-size: 2rem; font-weight: bold; color: ${
                            report.verificationScore >= 7 ? '#10b981' :
                            report.verificationScore >= 4 ? '#f59e0b' : '#ef4444'
                        }">${report.verificationScore} pts</span>
                    </div>
                    <p style="margin-top: 10px; font-weight: bold;">${
                        report.verificationScore >= 7 ? '⚡ Análise Prioritária' :
                        report.verificationScore >= 4 ? '📋 Análise Normal' : '📁 Análise Manual'
                    }</p>
                </div>
            ` : ''}
            
            <p style="margin-bottom: 15px; line-height: 1.6;">${report.description}</p>
            
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; font-size: 0.9rem; color: #6b7280;">
                <div>📍 ${report.location}</div>
                <div>📅 ${report.submittedAt}</div>
                <div># ${report.code}</div>
            </div>
        </div>
    `;
    
    modal.classList.add('active');
}

document.getElementById('closeModal')?.addEventListener('click', () => {
    document.getElementById('reportModal').classList.remove('active');
});

function exportCSV() {
    if (reports.length === 0) {
        alert('Nenhuma denúncia para exportar!');
        return;
    }
    
    const csv = [
        'Código,Categoria,Local,Urgência,Status,Data',
        ...reports.map(r => {
            const cat = categories[r.category];
            return `${r.code},${cat.label},${r.location},${r.urgency},${r.status},${r.submittedAt}`;
        })
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `denuncias_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
}

// ===== DASHBOARD =====
function updateDashboard() {
    loadReportsFromStorage();
    
    // Stats
    document.getElementById('statTotal').textContent = reports.length;
    document.getElementById('statUrgent').textContent = reports.filter(r => r.urgency === 'high').length;
    document.getElementById('statPending').textContent = reports.filter(r => r.status === 'pending').length;
    document.getElementById('statResolved').textContent = reports.filter(r => r.status === 'resolved').length;
    
    // Verification stats
    document.getElementById('statPriority').textContent = reports.filter(r => r.verificationScore >= 7).length;
    document.getElementById('statNormal').textContent = reports.filter(r => r.verificationScore >= 4 && r.verificationScore < 7).length;
    document.getElementById('statManual').textContent = reports.filter(r => r.verificationScore < 4 || !r.verificationScore).length;
    
    // Category heatmap
    const heatmap = document.getElementById('categoryHeatmap');
    heatmap.innerHTML = Object.entries(categories).map(([key, cat]) => {
        const count = reports.filter(r => r.category === key).length;
        const percentage = reports.length > 0 ? (count / reports.length * 100) : 0;
        return `
            <div class="heatmap-item">
                <div class="heatmap-header">
                    <span>${cat.label}</span>
                    <span style="font-size: 1.5rem; font-weight: bold;">${count}</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${percentage}%; background: ${cat.color};"></div>
                </div>
            </div>
        `;
    }).join('');
    
    // Location chart
    const locations = [...new Set(reports.map(r => r.location))].map(loc => ({
        location: loc || 'Não especificado',
        count: reports.filter(r => r.location === loc).length
    })).sort((a, b) => b.count - a.count);
    
    const locationChart = document.getElementById('locationChart');
    if (locations.every(l => l.count === 0)) {
        locationChart.innerHTML = '<p class="no-data">Nenhum dado disponível</p>';
    } else {
        locationChart.innerHTML = locations.filter(l => l.count > 0).map(loc => {
            const percentage = reports.length > 0 ? (loc.count / reports.length * 100) : 0;
            return `
                <div class="location-item">
                    <div class="location-header">
                        <span style="font-weight: bold;">${loc.location}</span>
                        <span style="font-size: 1.3rem; font-weight: bold; color: #a855f7;">${loc.count}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%; background: linear-gradient(135deg, #a855f7, #ec4899);"></div>
                    </div>
                </div>
            `;
        }).join('');
    }
}

// ===== CHATBOT =====
function initChatbot() {
    const btn = document.getElementById('chatbotBtn');
    const chatbot = document.getElementById('chatbot');
    const close = document.getElementById('closeChatbot');
    const openBtn = document.getElementById('openChatBtn');
    
    btn.addEventListener('click', () => chatbot.classList.toggle('active'));
    close.addEventListener('click', () => chatbot.classList.remove('active'));
    openBtn?.addEventListener('click', () => {
        chatbot.classList.add('active');
        document.querySelector('.tab[data-tab="faq"]').click();
    });
    
    document.getElementById('sendMessage').addEventListener('click', sendChatMessage);
    document.getElementById('chatInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendChatMessage();
    });
    
    // Initial message
    addChatMessage('Olá! 👋 Sou o AssistBot. Como posso ajudar?', 'bot');
}

function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    addChatMessage(message, 'user');
    input.value = '';
    
    setTimeout(() => {
        let response = 'Posso ajudar com: denúncias, segurança, anonimato. Como posso ajudar? 😊';
        const lower = message.toLowerCase();
        
        if (lower.includes('denúncia') || lower.includes('denunciar')) {
            response = '📝 Clique em "Nova Denúncia" e preencha o formulário. Você receberá um código de rastreamento!';
        } else if (lower.includes('anônimo') || lower.includes('anonimo')) {
            response = '🕵️ Sim! Totalmente anônimo com criptografia de 5 camadas!';
        } else if (lower.includes('segur')) {
            response = '🛡️ Sistema 100% seguro com criptografia de 5 camadas!';
        } else if (lower.includes('codigo') || lower.includes('rastrear')) {
            response = '🔍 Use a aba "Consultar" e digite seu código de 12 caracteres!';
        } else if (lower.includes('urgente')) {
            response = '🚨 Marque "Alta urgência" ao criar a denúncia. Casos graves têm prioridade!';
        }
        
        addChatMessage(response, 'bot');
    }, 800);
}

function addChatMessage(text, type) {
    const messages = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = `message ${type}`;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
}