const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const { getResources, getResourceById, createResource, addReview, deleteResource, seedFCRIT, searchOpenLibrary } = require('../controllers/resourceController');

router.get('/', verifyToken, getResources);
router.get('/search/openlibrary', verifyToken, searchOpenLibrary);
router.get('/:id', verifyToken, getResourceById);
router.post('/', verifyToken, createResource);
router.post('/:id/review', verifyToken, addReview);
router.delete('/:id', verifyToken, deleteResource);
router.post('/seed/fcrit', verifyToken, seedFCRIT);

module.exports = router;
