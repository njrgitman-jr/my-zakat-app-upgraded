//File path: server/utils/deviceInfo.js


function getDeviceInfo(req) {
    const userAgent = req.headers['user-agent'] || '';
    
    let device = 'Desktop';
    if (userAgent.match(/Mobile|Android|iPhone|iPad/i)) {
        device = 'Mobile';
    } else if (userAgent.match(/Tablet|iPad/i)) {
        device = 'Tablet';
    }
    
    let browser = 'Unknown';
    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) browser = 'Chrome';
    else if (userAgent.includes('Firefox')) browser = 'Firefox';
    else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) browser = 'Safari';
    else if (userAgent.includes('Edg')) browser = 'Edge';
    
    return {
        ip: req.ip || req.connection.remoteAddress || 'unknown',
        userAgent: userAgent,
        device: device,
        browser: browser
    };
}

module.exports = { getDeviceInfo };