const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const { getTasks, createTask, updateTask, deleteTask } = require('../controllers/tasksController');

router.route('/').get(verifyToken, getTasks).post(verifyToken, createTask);
router.route('/:id').put(verifyToken, updateTask).delete(verifyToken, deleteTask);

module.exports = router;
