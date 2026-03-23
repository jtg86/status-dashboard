const express = require('express');
const path = require('path');
const StatusChecker = require('./statusChecker');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0'; // Bind to all interfaces for tunnel support

// Trust proxy headers (for Cloudflare tunnel)
app.set('trust proxy', true);

// Initialize status checker
const statusChecker = new StatusChecker();

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// API endpoint for all statuses
app.get('/api/status', async (req, res) => {
    try {
        const statuses = await statusChecker.getAllStatuses();
        res.json({
            success: true,
            timestamp: new Date().toISOString(),
            services: statuses
        });
    } catch (error) {
        console.error('Error fetching statuses:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statuses'
        });
    }
});

// API endpoint for single service status
app.get('/api/status/:serviceId', async (req, res) => {
    try {
        const status = await statusChecker.getServiceStatus(req.params.serviceId);
        if (status) {
            res.json({ success: true, service: status });
        } else {
            res.status(404).json({ success: false, error: 'Service not found' });
        }
    } catch (error) {
        console.error('Error fetching service status:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch status' });
    }
});

// Force refresh endpoint
app.post('/api/refresh', async (req, res) => {
    try {
        await statusChecker.refreshAll();
        const statuses = await statusChecker.getAllStatuses();
        res.json({
            success: true,
            message: 'Statuses refreshed',
            timestamp: new Date().toISOString(),
            services: statuses
        });
    } catch (error) {
        console.error('Error refreshing statuses:', error);
        res.status(500).json({ success: false, error: 'Failed to refresh statuses' });
    }
});

// Start server - bind to HOST for tunnel compatibility
app.listen(PORT, HOST, () => {
    console.log(`🖥️  Driftsstatus Dashboard kjører på http://${HOST}:${PORT}`);
    console.log('📡 Starter initial statussjekk...');
    
    // Initial status check
    statusChecker.refreshAll().then(() => {
        console.log('✅ Initial statussjekk fullført');
    });
    
    // Refresh statuses every 5 minutes
    setInterval(() => {
        console.log('🔄 Oppdaterer statuser...');
        statusChecker.refreshAll().then(() => {
            console.log('✅ Statusoppdatering fullført');
        });
    }, 5 * 60 * 1000);
});
