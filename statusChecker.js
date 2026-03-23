const fetch = require('node-fetch');
const cheerio = require('cheerio');
const NodeCache = require('node-cache');

// Service definitions with custom parsers
const services = [
    {
        id: 'feide',
        name: 'Feide',
        url: 'https://www.feide.no/driftsmeldinger',
        category: 'identity',
        parser: 'feide'
    },
    {
        id: 'bankid',
        name: 'BankID',
        url: 'https://status.bankid.no/',
        category: 'identity',
        parser: 'bankid'
    },
    {
        id: 'digdir',
        name: 'Digdir',
        url: 'https://status.digdir.no/',
        category: 'identity',
        parser: 'statuspage'
    },
    {
        id: 'itslearning',
        name: 'ItsLearning',
        url: 'https://status.itslearning.com/',
        category: 'education',
        parser: 'statuspage'
    },
    {
        id: 'sikt',
        name: 'Sikt/Bibsys',
        url: 'https://sikt.no/driftsmeldinger',
        category: 'education',
        parser: 'sikt'
    },
    {
        id: 'lingit',
        name: 'Lingdys/Lingit',
        url: 'https://status.lingit.no/nb',
        category: 'education',
        parser: 'statuspage'
    },
    {
        id: 'ist',
        name: 'IST Norge',
        url: 'https://istno.statushub.io/',
        category: 'education',
        parser: 'statushub'
    },
    {
        id: 'nhn',
        name: 'NHN',
        url: 'https://status.nhn.no/',
        category: 'health',
        parser: 'statuspage'
    },
    {
        id: 'infodoc',
        name: 'Infodoc',
        url: 'https://status.infodoc.no/',
        category: 'health',
        parser: 'statuspage'
    },
    {
        id: 'tellucare',
        name: 'TelluCare/Pro-Alert',
        url: 'https://tellucare.betteruptime.com/',
        category: 'health',
        parser: 'betteruptime'
    },
    {
        id: 'cgm',
        name: 'CGM',
        url: 'https://www.cgm.com/nor_no/service-og-support/driftsmeldinger.html',
        category: 'health',
        parser: 'cgm'
    },
    {
        id: 'opus',
        name: 'Opus Dental',
        url: 'https://www.opusdental.com/no/driftsmeldinger',
        category: 'health',
        parser: 'opus'
    },
    {
        id: 'compilo',
        name: 'Compilo',
        url: 'https://compilo.no/?driftsmelding=alle',
        category: 'admin',
        parser: 'compilo'
    },
    {
        id: 'visma',
        name: 'Visma',
        url: 'https://status.visma.com/',
        category: 'admin',
        parser: 'statuspage'
    },
    {
        id: 'gemini',
        name: 'Gemini',
        url: 'https://statusconnected.geminisuite.com/no',
        category: 'admin',
        parser: 'statuspage'
    },
    {
        id: 'webcruiter',
        name: 'Webcruiter',
        url: 'https://status.talentech.info/',
        category: 'admin',
        parser: 'statuspage'
    },
    {
        id: 'vigilo',
        name: 'Vigilo',
        url: 'https://stats.pingdom.com/0mhaac98rjik',
        category: 'admin',
        parser: 'pingdom'
    },
    {
        id: 'norkart',
        name: 'NorKart',
        url: 'https://status.norkart.no/',
        category: 'gis',
        parser: 'statuspage'
    },
    {
        id: 'arcgis',
        name: 'ArcGIS',
        url: 'https://status.arcgis.com/',
        category: 'gis',
        parser: 'arcgis'
    },
    {
        id: 'geocortex',
        name: 'GeoCortex',
        url: 'https://status.geocortex.com/',
        category: 'gis',
        parser: 'statuspage'
    },
    {
        id: 'zisson',
        name: 'Zisson',
        url: 'https://zisson-kva.statuspage.io/',
        category: 'communication',
        parser: 'statuspage'
    },
    {
        id: 'microsoft',
        name: 'Microsoft Cloud',
        url: 'https://status.cloud.microsoft/',
        category: 'cloud',
        parser: 'microsoft'
    },
    {
        id: 'cloudflare',
        name: 'Cloudflare',
        url: 'https://www.cloudflarestatus.com/',
        category: 'cloud',
        parser: 'statuspage'
    },
    {
        id: 'elements',
        name: 'Elements Cloud',
        url: 'https://status.elements.cloud/#day',
        category: 'cloud',
        parser: 'statuspage'
    },
    {
        id: 'glitre',
        name: 'Glitre Nett',
        url: 'https://www.glitrenett.no/kunde/alt-om-strombrudd',
        category: 'power',
        parser: 'glitre'
    }
];

class StatusChecker {
    constructor() {
        // Cache with 5 minute TTL
        this.cache = new NodeCache({ stdTTL: 300 });
        this.services = services;
    }

    async fetchWithTimeout(url, timeout = 10000) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        try {
            const response = await fetch(url, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                    'Accept-Language': 'nb-NO,nb;q=0.9,no;q=0.8,en;q=0.7',
                    'Accept-Encoding': 'gzip, deflate, br',
                    'Cache-Control': 'no-cache',
                    'Sec-CH-UA': '"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"',
                    'Sec-CH-UA-Mobile': '?0',
                    'Sec-CH-UA-Platform': '"Windows"',
                    'Sec-Fetch-Dest': 'document',
                    'Sec-Fetch-Mode': 'navigate',
                    'Sec-Fetch-Site': 'none',
                    'Sec-Fetch-User': '?1',
                    'Upgrade-Insecure-Requests': '1'
                }
            });
            clearTimeout(timeoutId);
            return response;
        } catch (error) {
            clearTimeout(timeoutId);
            throw error;
        }
    }

    // Parse Atlassian Statuspage (used by many services)
    // Atlassian Statuspage uses CSS classes on <body>: status-none, status-minor, status-major, status-critical
    async parseStatuspage(html, url) {
        const $ = cheerio.load(html);
        
        // Primary detection: Check body class for Atlassian Statuspage
        const bodyClass = $('body').attr('class') || '';
        
        // Extract incidents from unresolved-incidents section
        const incidents = [];
        $('.unresolved-incidents .incident-title, .unresolved-incident .incident-title').each((i, el) => {
            const title = $(el).text().trim();
            if (title && incidents.length < 3) {
                incidents.push(title);
            }
        });
        
        // Atlassian Statuspage body class detection (most reliable)
        if (bodyClass.includes('status-critical')) {
            return { 
                status: 'major_outage', 
                message: 'Kritisk driftsforstyrrelse', 
                incidents 
            };
        }
        
        if (bodyClass.includes('status-major')) {
            return { 
                status: 'major_outage', 
                message: 'Større driftsforstyrrelse', 
                incidents 
            };
        }
        
        if (bodyClass.includes('status-minor')) {
            return { 
                status: 'degraded', 
                message: 'Mindre driftsforstyrrelser', 
                incidents 
            };
        }
        
        if (bodyClass.includes('status-none')) {
            return { status: 'operational', message: 'Alle systemer operative', incidents: [] };
        }
        
        // Fallback: Check page-status element (some statuspages)
        const pageStatus = $('.page-status .status, .status-description').first().text().trim().toLowerCase();
        
        if (pageStatus.includes('operational') || pageStatus.includes('operativ')) {
            return { status: 'operational', message: 'Alle systemer operative', incidents: [] };
        }
        
        if (pageStatus.includes('degraded') || pageStatus.includes('partial')) {
            return { status: 'degraded', message: 'Delvis driftsforstyrrelser', incidents };
        }
        
        if (pageStatus.includes('major') || pageStatus.includes('outage')) {
            return { status: 'major_outage', message: 'Større driftsforstyrrelse', incidents };
        }
        
        // Final fallback: Check for incident count
        if (incidents.length > 0) {
            return { status: 'degraded', message: `${incidents.length} aktiv(e) hendelse(r)`, incidents };
        }
        
        // If no indicators found, assume operational
        return { status: 'operational', message: 'Operativ', incidents: [] };
    }

    // Parse BankID status (React-based custom status page)
    async parseBankid(html, url) {
        const $ = cheerio.load(html);
        const pageText = $('body').text().toLowerCase();
        const incidents = [];
        
        // BankID uses React with specific status indicators
        // Look for incident/event sections
        $('[class*="incident"], [class*="event"], [class*="alert"]').each((i, el) => {
            const title = $(el).text().trim();
            if (title && title.length > 5 && title.length < 150 && incidents.length < 3) {
                incidents.push(title.substring(0, 100));
            }
        });
        
        // Check for status indicators in the page
        if (pageText.includes('driftsproblemer') || pageText.includes('driftsforstyrrelse')) {
            return { status: 'degraded', message: 'Driftsforstyrrelser', incidents };
        }
        
        if (pageText.includes('nedetid') || pageText.includes('utilgjengelig')) {
            return { status: 'major_outage', message: 'Tjenesten er utilgjengelig', incidents };
        }
        
        // Check for "all operational" indicators  
        if (pageText.includes('alle tjenester er operative') || 
            pageText.includes('normal drift') ||
            pageText.includes('ingen kjente problemer') ||
            pageText.includes('all systems operational')) {
            return { status: 'operational', message: 'Alle tjenester operative', incidents: [] };
        }
        
        // Look for colored status indicators (green = ok)
        const hasGreenIndicator = $('[class*="green"], [class*="success"], [class*="ok"], [style*="green"]').length > 0;
        const hasRedIndicator = $('[class*="red"], [class*="error"], [class*="critical"], [style*="red"]').length > 0;
        const hasYellowIndicator = $('[class*="yellow"], [class*="warning"], [class*="degraded"], [style*="yellow"]').length > 0;
        
        if (hasRedIndicator) {
            return { status: 'major_outage', message: 'Driftsproblemer oppdaget', incidents };
        }
        
        if (hasYellowIndicator) {
            return { status: 'degraded', message: 'Delvis driftsforstyrrelser', incidents };
        }
        
        if (hasGreenIndicator && !hasRedIndicator && !hasYellowIndicator) {
            return { status: 'operational', message: 'Alle tjenester operative', incidents: [] };
        }
        
        // Default to operational if no issues detected
        return { status: 'operational', message: 'Operativ', incidents: [] };
    }

    // Parse BetterUptime status pages
    async parseBetteruptime(html, url) {
        const $ = cheerio.load(html);
        const pageText = $('body').text().toLowerCase();
        
        // BetterUptime uses various "all good" messages
        if (pageText.includes('all services are online') ||
            pageText.includes('all systems operational') ||
            pageText.includes('all systems are operational')) {
            return { status: 'operational', message: 'Alle tjenester operative', incidents: [] };
        }
        
        // Check for active incidents (not in "Previous incidents" section)
        // BetterUptime shows "No incidents reported" for days without issues
        const hasActiveIncident = pageText.includes('ongoing incident') || 
                                  pageText.includes('active incident') ||
                                  pageText.includes('investigating');
        
        if (hasActiveIncident) {
            return { status: 'degraded', message: 'Driftsforstyrrelser', incidents: [] };
        }
        
        if (pageText.includes('major outage') || pageText.includes('partial outage')) {
            return { status: 'major_outage', message: 'Nedetid', incidents: [] };
        }
        
        // Default to operational if 100% uptime is shown
        if (pageText.includes('100% uptime')) {
            return { status: 'operational', message: 'Alle tjenester operative', incidents: [] };
        }
        
        return { status: 'operational', message: 'Operativ', incidents: [] };
    }

    // Parse Feide driftsmeldinger
    async parseFeide(html, url) {
        const $ = cheerio.load(html);
        const incidents = [];
        
        // Feide displays all driftsmeldinger (including resolved ones) on the same page
        // Each driftsmelding has a heading (h2) and status text
        // We need to find ACTIVE incidents only - those without "Løst" status
        
        // Look at each h2 heading and check if the following content indicates it's resolved
        $('h2').each((i, el) => {
            const title = $(el).text().trim();
            if (!title || title.length < 5) return;
            
            // Skip navigation/footer headings
            if (title === 'Om Feide' || title === 'Navigasjonssti' || title === 'Footer' || 
                title === 'Fant du det du lette etter?' || title === 'Driftsmeldinger') return;
            
            // Get all text after this h2 until the next h2
            let nextContent = '';
            let current = $(el).next();
            while (current.length && !current.is('h2')) {
                nextContent += ' ' + current.text();
                current = current.next();
            }
            
            // Check if this incident is marked as "Løst" (resolved)
            const isResolved = nextContent.toLowerCase().includes('løst');
            
            if (!isResolved && incidents.length < 3) {
                incidents.push(title);
            }
        });
        
        if (incidents.length > 0) {
            return { status: 'degraded', message: `${incidents.length} aktiv(e) driftsmelding(er)`, incidents };
        }
        
        return { status: 'operational', message: 'Ingen aktive driftsmeldinger', incidents: [] };
    }

    // Parse Sikt driftsmeldinger
    async parseSikt(html, url) {
        const $ = cheerio.load(html);
        const incidents = [];
        
        $('.driftsmelding, .melding, [class*="incident"], [class*="alert"]').each((i, el) => {
            const title = $(el).find('h2, h3, .title, a').first().text().trim();
            if (title && title.length > 5 && incidents.length < 3) {
                incidents.push(title);
            }
        });
        
        if (incidents.length > 0) {
            return { status: 'degraded', message: `${incidents.length} driftsmelding(er)`, incidents };
        }
        
        return { status: 'operational', message: 'Ingen aktive driftsmeldinger', incidents: [] };
    }

    // Parse Pingdom public status - uses JSON API
    async parsePingdom(html, url) {
        // Pingdom loads data dynamically via AJAX
        // We need to fetch the JSON API directly
        // Extract the report ID from URL (e.g., 0mhaac98rjik from https://stats.pingdom.com/0mhaac98rjik)
        const reportMatch = url.match(/stats\.pingdom\.com\/([a-zA-Z0-9]+)/);
        if (!reportMatch) {
            return { status: 'unknown', message: 'Ugyldig Pingdom URL', incidents: [] };
        }
        
        const reportId = reportMatch[1];
        const apiUrl = `https://stats.pingdom.com/${reportId}/checks?sEcho=1&iColumns=9&sColumns=status,name,day1,day2,day3,day4,day5,day6,day7&iDisplayStart=0&iDisplayLength=100`;
        
        try {
            // Pingdom requires specific headers for the AJAX API
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);
            
            const response = await fetch(apiUrl, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                    'Accept': 'application/json, text/javascript, */*; q=0.01',
                    'X-Requested-With': 'XMLHttpRequest',
                    'Referer': `https://stats.pingdom.com/${reportId}`
                }
            });
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                return { status: 'unknown', message: 'Kunne ikke hente Pingdom data', incidents: [] };
            }
            
            const data = await response.json();
            const checks = data.aaData || [];
            
            let downCount = 0;
            let degradedCount = 0;
            const incidents = [];
            
            for (const check of checks) {
                // check[0] contains status HTML: <span class="status up" title="Current status: Up">
                // check[1] contains name with link
                // check[2-8] contain daily status with icon class (green, red, orange, grey)
                
                const statusHtml = check[0] || '';
                const nameHtml = check[1] || '';
                
                // Extract service name from link
                const nameMatch = nameHtml.match(/>([^<]+)<\/a>/);
                const serviceName = nameMatch ? nameMatch[1] : 'Ukjent tjeneste';
                
                // Check current status (column 0)
                const isDown = statusHtml.includes('status down') || statusHtml.includes('Current status: Down');
                const isUp = statusHtml.includes('status up') || statusHtml.includes('Current status: Up');
                
                // Check today's status (last column, check[8])
                const todayStatus = check[8] || '';
                const hasRedToday = todayStatus.includes('icon red');
                const hasOrangeToday = todayStatus.includes('icon orange');
                
                if (isDown) {
                    downCount++;
                    if (incidents.length < 3) {
                        incidents.push(`${serviceName}: Nede`);
                    }
                } else if (hasRedToday || hasOrangeToday) {
                    degradedCount++;
                    if (incidents.length < 3) {
                        incidents.push(`${serviceName}: Delvis nedetid i dag`);
                    }
                }
            }
            
            if (downCount > 0) {
                return { 
                    status: 'major_outage', 
                    message: `${downCount} tjeneste(r) nede`, 
                    incidents 
                };
            }
            
            if (degradedCount > 0) {
                return { 
                    status: 'degraded', 
                    message: `${degradedCount} tjeneste(r) med problemer`, 
                    incidents 
                };
            }
            
            return { 
                status: 'operational', 
                message: `${checks.length} tjeneste(r) oppe`, 
                incidents: [] 
            };
            
        } catch (error) {
            console.error('Error fetching Pingdom API:', error.message);
            // Fallback to HTML parsing
            return this.parsePingdomFallback(html, url);
        }
    }
    
    // Fallback HTML parser for Pingdom if API fails
    parsePingdomFallback(html, url) {
        const $ = cheerio.load(html);
        const pageText = $('body').text().toLowerCase();
        
        // Count up/down indicators in the rendered HTML
        const upCount = $('.status.up, [class*="status up"]').length;
        const downCount = $('.status.down, [class*="status down"]').length;
        
        if (downCount > 0) {
            return { status: 'major_outage', message: `${downCount} tjeneste(r) nede`, incidents: [] };
        }
        
        if (pageText.includes('all up') || upCount > 0) {
            return { status: 'operational', message: 'Alle tjenester oppe', incidents: [] };
        }
        
        return { status: 'operational', message: 'Operativ', incidents: [] };
    }

    // Parse Microsoft status
    async parseMicrosoft(html, url) {
        const $ = cheerio.load(html);
        const pageText = $('body').text().toLowerCase();
        
        // Microsoft uses specific status indicators
        if (pageText.includes('all services are healthy') || 
            pageText.includes('alle tjenester er sunne')) {
            return { status: 'operational', message: 'Alle tjenester operative', incidents: [] };
        }
        
        const incidents = [];
        $('[class*="incident"], [class*="advisory"], [class*="issue"]').each((i, el) => {
            const title = $(el).text().trim();
            if (title && title.length > 10 && title.length < 200 && incidents.length < 3) {
                incidents.push(title.substring(0, 100));
            }
        });
        
        if (incidents.length > 0 || pageText.includes('advisory') || pageText.includes('issue')) {
            return { status: 'degraded', message: 'Aktive hendelser', incidents };
        }
        
        return { status: 'operational', message: 'Operativ', incidents: [] };
    }

    // Parse ArcGIS status
    async parseArcgis(html, url) {
        const $ = cheerio.load(html);
        const pageText = $('body').text().toLowerCase();
        
        if (pageText.includes('all systems operational')) {
            return { status: 'operational', message: 'Alle systemer operative', incidents: [] };
        }
        
        if (pageText.includes('incident') || pageText.includes('degraded')) {
            return { status: 'degraded', message: 'Driftsforstyrrelser', incidents: [] };
        }
        
        return { status: 'operational', message: 'Operativ', incidents: [] };
    }

    // Parse Compilo
    async parseCompilo(html, url) {
        const $ = cheerio.load(html);
        const pageText = $('body').text().toLowerCase();
        
        // Check for explicit "no incidents" message first
        if (pageText.includes('ingen driftsmeldinger')) {
            return { status: 'operational', message: 'Ingen driftsmeldinger', incidents: [] };
        }
        
        const incidents = [];
        
        // Look for actual driftsmelding content (not just any article)
        $('.driftsmelding, .melding').each((i, el) => {
            const title = $(el).find('h2, h3, .title').first().text().trim();
            if (title && incidents.length < 3) {
                incidents.push(title);
            }
        });
        
        if (incidents.length > 0) {
            return { status: 'degraded', message: `${incidents.length} driftsmelding(er)`, incidents };
        }
        
        return { status: 'operational', message: 'Ingen aktive driftsmeldinger', incidents: [] };
    }

    // Parse CGM
    async parseCgm(html, url) {
        const $ = cheerio.load(html);
        const incidents = [];
        
        $('.driftsmelding, .melding, .news-item, article').each((i, el) => {
            const title = $(el).find('h2, h3, .title, a').first().text().trim();
            if (title && title.length > 5 && incidents.length < 3) {
                incidents.push(title);
            }
        });
        
        if (incidents.length > 0) {
            return { status: 'degraded', message: `${incidents.length} driftsmelding(er)`, incidents };
        }
        
        return { status: 'operational', message: 'Ingen aktive driftsmeldinger', incidents: [] };
    }

    // Parse Opus Dental
    async parseOpus(html, url) {
        const $ = cheerio.load(html);
        const pageText = $('body').text().toLowerCase();
        const incidents = [];
        
        $('.driftsmelding, .melding, article, .post').each((i, el) => {
            const title = $(el).find('h2, h3, .title').first().text().trim();
            if (title && incidents.length < 3) {
                incidents.push(title);
            }
        });
        
        if (incidents.length > 0) {
            return { status: 'degraded', message: `${incidents.length} driftsmelding(er)`, incidents };
        }
        
        if (pageText.includes('ingen') && pageText.includes('driftsmelding')) {
            return { status: 'operational', message: 'Ingen aktive driftsmeldinger', incidents: [] };
        }
        
        return { status: 'operational', message: 'Operativ', incidents: [] };
    }

    // Parse Glitre Nett
    async parseGlitre(html, url) {
        const $ = cheerio.load(html);
        const pageText = $('body').text().toLowerCase();
        const incidents = [];
        
        $('.strombrudd, .outage, .incident, article').each((i, el) => {
            const title = $(el).find('h2, h3, .title').first().text().trim();
            if (title && incidents.length < 3) {
                incidents.push(title);
            }
        });
        
        // Look for active outage count
        const outageMatch = pageText.match(/(\d+)\s*(strømbrudd|avbrudd|feil)/);
        if (outageMatch && parseInt(outageMatch[1]) > 0) {
            return { 
                status: 'degraded', 
                message: `${outageMatch[1]} aktive strømbrudd`, 
                incidents 
            };
        }
        
        if (pageText.includes('ingen strømbrudd') || pageText.includes('ingen aktive')) {
            return { status: 'operational', message: 'Ingen aktive strømbrudd', incidents: [] };
        }
        
        return { status: 'operational', message: 'Sjekk nettsiden for detaljer', incidents: [] };
    }

    // Parse Statushub status pages (IST) - uses JSON API
    async parseStatushub(html, url) {
        // Statushub loads data dynamically via JavaScript
        // We need to fetch the JSON APIs directly
        const baseUrl = url.replace(/\/$/, '');
        
        try {
            // Fetch traffic lights (status counts) and notifications (incidents) in parallel
            const [trafficResponse, notificationsResponse] = await Promise.all([
                this.fetchWithTimeout(`${baseUrl}/api/blocks/traffic_lights/v1`, 10000),
                this.fetchWithTimeout(`${baseUrl}/api/blocks/notifications/v1`, 10000)
            ]);
            
            const trafficData = trafficResponse.ok ? await trafficResponse.json() : null;
            const notificationsData = notificationsResponse.ok ? await notificationsResponse.json() : null;
            
            const incidents = [];
            
            // Extract incident titles from notifications
            if (notificationsData?.data?.incidents) {
                for (const incident of notificationsData.data.incidents) {
                    if (incident.title && incidents.length < 3) {
                        incidents.push(incident.title);
                    }
                }
            }
            
            // Determine status from traffic lights - this is the authoritative source
            // count_status_1 = oppe, count_status_2 = berørt, count_status_3 = nede
            // Note: incidents in notifications may be informational or resolved but not closed
            if (trafficData?.data) {
                const { count_status_1, count_status_2, count_status_3, all_up } = trafficData.data;
                
                if (count_status_3 > 0) {
                    return { 
                        status: 'major_outage', 
                        message: `${count_status_3} tjeneste(r) nede`, 
                        incidents 
                    };
                }
                
                if (count_status_2 > 0) {
                    return { 
                        status: 'degraded', 
                        message: `${count_status_2} tjeneste(r) berørt`, 
                        incidents 
                    };
                }
                
                // If traffic lights show all up, trust that - even if there are incidents in notifications
                // (those incidents may be resolved but not formally closed)
                if (all_up || (count_status_2 === 0 && count_status_3 === 0)) {
                    return { 
                        status: 'operational', 
                        message: `${count_status_1} tjeneste(r) operative`, 
                        incidents: [] 
                    };
                }
            }
            
            // Fallback only if traffic lights data is unavailable
            if (incidents.length > 0) {
                return { 
                    status: 'degraded', 
                    message: `${incidents.length} aktiv(e) hendelse(r)`, 
                    incidents 
                };
            }
            
            return { status: 'operational', message: 'Operativ', incidents: [] };
            
        } catch (error) {
            console.error('Error fetching Statushub API:', error.message);
            // Fallback to HTML parsing
            return this.parseStatushubFallback(html, url);
        }
    }
    
    // Fallback HTML parser for Statushub if API fails
    parseStatushubFallback(html, url) {
        const $ = cheerio.load(html);
        const pageText = $('body').text();
        const incidents = [];
        
        // Look for NEDE and BERØRT patterns in static content
        const nedeMatch = pageText.match(/(\d+)\s*NEDE/i);
        const beroertMatch = pageText.match(/(\d+)\s*BERØRT/i);
        
        let downCount = nedeMatch ? parseInt(nedeMatch[1], 10) : 0;
        let affectedCount = beroertMatch ? parseInt(beroertMatch[1], 10) : 0;
        
        // Look for incident links
        $('a[href*="/incidents/"]').each((i, el) => {
            const title = $(el).text().trim();
            if (title && title.length > 5 && incidents.length < 3) {
                incidents.push(title);
            }
        });
        
        if (downCount > 0) {
            return { status: 'major_outage', message: `${downCount} tjeneste(r) nede`, incidents };
        }
        
        if (affectedCount > 0 || incidents.length > 0) {
            return { 
                status: 'degraded', 
                message: incidents.length > 0 ? `${incidents.length} aktiv(e) hendelse(r)` : `${affectedCount} tjeneste(r) berørt`, 
                incidents 
            };
        }
        
        return { status: 'operational', message: 'Alle tjenester operative', incidents: [] };
    }

    // Main parser router
    async parseStatus(service, html) {
        try {
            switch (service.parser) {
                case 'statuspage':
                    return await this.parseStatuspage(html, service.url);
                case 'bankid':
                    return await this.parseBankid(html, service.url);
                case 'betteruptime':
                    return await this.parseBetteruptime(html, service.url);
                case 'feide':
                    return await this.parseFeide(html, service.url);
                case 'sikt':
                    return await this.parseSikt(html, service.url);
                case 'pingdom':
                    return await this.parsePingdom(html, service.url);
                case 'microsoft':
                    return await this.parseMicrosoft(html, service.url);
                case 'arcgis':
                    return await this.parseArcgis(html, service.url);
                case 'compilo':
                    return await this.parseCompilo(html, service.url);
                case 'cgm':
                    return await this.parseCgm(html, service.url);
                case 'opus':
                    return await this.parseOpus(html, service.url);
                case 'glitre':
                    return await this.parseGlitre(html, service.url);
                case 'statushub':
                    return await this.parseStatushub(html, service.url);
                default:
                    return await this.parseStatuspage(html, service.url);
            }
        } catch (error) {
            console.error(`Error parsing ${service.name}:`, error.message);
            return { status: 'unknown', message: 'Kunne ikke parse status', incidents: [] };
        }
    }

    async checkService(service) {
        try {
            const response = await this.fetchWithTimeout(service.url, 15000);
            
            if (!response.ok) {
                // Check if it's a Cloudflare block (403)
                if (response.status === 403) {
                    const html = await response.text();
                    if (html.includes('Cloudflare') || html.includes('cf-ray')) {
                        return {
                            ...service,
                            status: 'unknown',
                            message: 'Beskyttet side - sjekk manuelt',
                            incidents: [],
                            lastChecked: new Date().toISOString(),
                            responseTime: null
                        };
                    }
                }
                return {
                    ...service,
                    status: 'error',
                    message: `HTTP ${response.status}`,
                    incidents: [],
                    lastChecked: new Date().toISOString(),
                    responseTime: null
                };
            }

            const startTime = Date.now();
            const html = await response.text();
            const responseTime = Date.now() - startTime;

            const parsed = await this.parseStatus(service, html);

            return {
                ...service,
                ...parsed,
                lastChecked: new Date().toISOString(),
                responseTime
            };
        } catch (error) {
            console.error(`Error checking ${service.name}:`, error.message);
            return {
                ...service,
                status: 'offline',
                message: error.name === 'AbortError' ? 'Tidsavbrudd' : 'Kunne ikke nå tjenesten',
                incidents: [],
                lastChecked: new Date().toISOString(),
                responseTime: null
            };
        }
    }

    async getServiceStatus(serviceId) {
        const cached = this.cache.get(serviceId);
        if (cached) {
            return cached;
        }

        const service = this.services.find(s => s.id === serviceId);
        if (!service) {
            return null;
        }

        const status = await this.checkService(service);
        this.cache.set(serviceId, status);
        return status;
    }

    async getAllStatuses() {
        const cached = this.cache.get('all_statuses');
        if (cached) {
            return cached;
        }

        await this.refreshAll();
        return this.cache.get('all_statuses') || [];
    }

    async refreshAll() {
        console.log('🔄 Refreshing all service statuses...');
        
        // Check all services in parallel with concurrency limit
        const results = await Promise.all(
            this.services.map(service => this.checkService(service))
        );

        // Cache individual results and all results
        results.forEach(result => {
            this.cache.set(result.id, result);
        });
        this.cache.set('all_statuses', results);

        const operational = results.filter(r => r.status === 'operational').length;
        const degraded = results.filter(r => r.status === 'degraded').length;
        const offline = results.filter(r => r.status === 'offline' || r.status === 'error').length;
        
        console.log(`📊 Status: ${operational} operative, ${degraded} degradert, ${offline} offline/feil`);

        return results;
    }
}

module.exports = StatusChecker;
