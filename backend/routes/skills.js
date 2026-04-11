const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const { getPaths, getPathById, getUserProgress, enrollPath, completeMilestone, assessSkill, getSkillStats, seedPaths } = require('../controllers/skillController');

router.get('/paths', verifyToken, getPaths);
router.get('/paths/:id', verifyToken, getPathById);
router.get('/progress', verifyToken, getUserProgress);
router.get('/stats', verifyToken, getSkillStats);
router.post('/enroll/:pathId', verifyToken, enrollPath);
router.put('/progress/:pathId/complete/:milestoneId', verifyToken, completeMilestone);
router.post('/assess', verifyToken, assessSkill);
router.post('/seed', verifyToken, seedPaths);

module.exports = router;
