// File path: server/services/session.service.js

const { v4: uuidv4 } = require('uuid');
const { sequelize } = require('../models');
const { Op } = require('sequelize');
const UserSession = require('../models/UserSession.model');

class SessionService {
    
    async createSession(userId, companyId, deviceInfo = null) {
        const transaction = await sequelize.transaction();
        
        try {
            console.log(`📝 Creating session for user: ${userId}`);
            const sessionId = uuidv4();
            
            // Find and kill existing session
            const existingSession = await UserSession.findOne({
                where: {
                    user_id: userId,
                    company_id: companyId,
                    is_active: true,
                    expires_at: { [Op.gt]: new Date() }  // ✅ FIXED: use Op, not sequelize.Op
                },
                transaction
            });
            
            let wasKilled = false;
            let oldSessionId = null;
            
            if (existingSession) {
                oldSessionId = existingSession.session_id;
                await existingSession.update({
                    is_active: false
                }, { transaction });
                wasKilled = true;
                console.log(`🔪 Killed old session: ${oldSessionId}`);
            }
            
            // Calculate expiry (24 hours from now)
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 24);
            
            // Create new session
            await UserSession.create({
                session_id: sessionId,
                user_id: userId,
                company_id: companyId,
                device_info: deviceInfo?.device || 'Unknown',
                ip_address: deviceInfo?.ip || 'unknown',
                user_agent: deviceInfo?.userAgent || 'unknown',
                login_time: new Date(),
                last_activity: new Date(),
                expires_at: expiresAt,
                is_active: true
            }, { transaction });
            
            await transaction.commit();
            console.log(`✅ Session created: ${sessionId}`);
            
            return {
                sessionId: sessionId,
                wasKilled: wasKilled,
                oldSessionId: oldSessionId
            };
            
        } catch (error) {
            await transaction.rollback();
            console.error('❌ Session creation error:', error);
            throw new Error('Failed to create session');
        }
    }
    
    async validateSession(userId, companyId, sessionId) {
        try {
            const session = await UserSession.findOne({
                where: {
                    user_id: userId,
                    company_id: companyId,
                    session_id: sessionId,
                    is_active: true,
                    expires_at: { [Op.gt]: new Date() }  // ✅ FIXED: use Op, not sequelize.Op
                }
            });
            
            if (!session) {
                console.log(`❌ Session not found for user ${userId}`);
                return false;
            }
            
            // Update last activity
            await session.update({
                last_activity: new Date()
            });
            
            console.log(`✅ Session validated for user ${userId}`);
            return true;
            
        } catch (error) {
            console.error('Session validation error:', error);
            return true; // Allow access if DB error
        }
    }
    
    async logoutSession(userId, companyId, sessionId = null) {
        try {
            const whereClause = {
                user_id: userId,
                company_id: companyId,
                is_active: true
            };
            
            if (sessionId) {
                whereClause.session_id = sessionId;
            }
            
            await UserSession.update(
                { is_active: false },
                { where: whereClause }
            );
            
            console.log(`✅ Logged out user ${userId}`);
            return true;
            
        } catch (error) {
            console.error('Logout error:', error);
            return false;
        }
    }
}

module.exports = new SessionService();