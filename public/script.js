// Configuration
const API_BASE = '/api';
const REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

// State
let servicesData = [];
let lastUpdate = null;

// DOM Elements
const timestampEl = document.getElementById('timestamp');
const refreshBtn = document.getElementById('refresh-btn');
const searchInput = document.getElementById('search');
const dashboard = document.getElementById('dashboard');
const countOperational = document.getElementById('count-operational');
const countDegraded = document.getElementById('count-degraded');
const countOffline = document.getElementById('count-offline');

// Format timestamp
function formatTimestamp(date) {
    const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    };
    return new Date(date).toLocaleDateString('nb-NO', options);
}

// Update status summary counts
function updateSummary() {
    const operational = servicesData.filter(s => s.status === 'operational').length;
    const degraded = servicesData.filter(s => s.status === 'degraded' || s.status === 'unknown').length;
    const offline = servicesData.filter(s => 
        s.status === 'offline' || s.status === 'error' || s.status === 'major_outage'
    ).length;

    countOperational.textContent = operational;
    countDegraded.textContent = degraded;
    countOffline.textContent = offline;
}

// Update a single service card
function updateServiceCard(service) {
    const card = document.querySelector(`[data-service="${service.id}"]`);
    if (!card) return;

    const indicator = card.querySelector('.status-indicator');
    const statusText = card.querySelector('.service-status');

    // Remove old status classes
    indicator.classList.remove('loading', 'operational', 'degraded', 'major_outage', 'offline', 'error', 'unknown');
    card.classList.remove('status-operational', 'status-degraded', 'status-major_outage', 'status-offline', 'status-error');

    // Add new status class
    indicator.classList.add(service.status);
    card.classList.add(`status-${service.status}`);

    // Update status text
    statusText.textContent = service.message || 'Ukjent status';
    statusText.className = `service-status ${service.status}`;

    // Update tooltip with incidents
    if (service.incidents && service.incidents.length > 0) {
        card.setAttribute('data-incidents', service.incidents.slice(0, 2).join(' | '));
    } else {
        card.removeAttribute('data-incidents');
    }

    // Update indicator title
    const statusTitles = {
        operational: 'Operativ',
        degraded: 'Degradert ytelse',
        major_outage: 'Større driftsforstyrrelse',
        offline: 'Utilgjengelig',
        error: 'Feil ved sjekk',
        unknown: 'Ukjent status'
    };
    indicator.title = statusTitles[service.status] || 'Ukjent';
}

// Fetch statuses from API
async function fetchStatuses(forceRefresh = false) {
    try {
        refreshBtn.classList.add('loading');
        
        const endpoint = forceRefresh ? '/api/refresh' : '/api/status';
        const method = forceRefresh ? 'POST' : 'GET';
        
        const response = await fetch(endpoint, { method });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        if (data.success && data.services) {
            servicesData = data.services;
            lastUpdate = data.timestamp;

            // Update UI
            servicesData.forEach(service => updateServiceCard(service));
            updateSummary();
            timestampEl.textContent = formatTimestamp(lastUpdate);
        }
    } catch (error) {
        console.error('Error fetching statuses:', error);
        timestampEl.textContent = 'Feil ved henting av status';
        
        // Set all cards to unknown state
        document.querySelectorAll('.service-card').forEach(card => {
            const indicator = card.querySelector('.status-indicator');
            const statusText = card.querySelector('.service-status');
            indicator.classList.remove('loading');
            indicator.classList.add('unknown');
            statusText.textContent = 'Kunne ikke hente status';
            statusText.className = 'service-status error';
        });
    } finally {
        refreshBtn.classList.remove('loading');
    }
}

// Search functionality
function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase().trim();
    const categories = document.querySelectorAll('.category');

    categories.forEach(category => {
        const cards = category.querySelectorAll('.service-card');
        let visibleCount = 0;

        cards.forEach(card => {
            const serviceName = card.querySelector('h3').textContent.toLowerCase();
            const serviceDesc = card.querySelector('.service-desc').textContent.toLowerCase();
            const serviceStatus = card.querySelector('.service-status').textContent.toLowerCase();

            if (serviceName.includes(searchTerm) || 
                serviceDesc.includes(searchTerm) || 
                serviceStatus.includes(searchTerm)) {
                card.classList.remove('hidden');
                visibleCount++;
            } else {
                card.classList.add('hidden');
            }
        });

        // Hide category if no visible cards
        if (visibleCount === 0) {
            category.classList.add('hidden');
        } else {
            category.classList.remove('hidden');
        }
    });
}

// Initialize
function init() {
    // Event listeners
    refreshBtn.addEventListener('click', () => fetchStatuses(true));
    searchInput.addEventListener('input', handleSearch);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            searchInput.focus();
        }
        if (e.key === 'Escape') {
            searchInput.value = '';
            searchInput.dispatchEvent(new Event('input'));
            searchInput.blur();
        }
    });

    // Initial fetch
    fetchStatuses();

    // Auto-refresh every 5 minutes
    setInterval(() => fetchStatuses(), REFRESH_INTERVAL);
}

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
