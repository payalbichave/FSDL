/**
 * Pagination middleware — adds req.pagination with page, limit, skip.
 * Usage: router.get('/', paginate, controller);
 * Query params: ?page=1&limit=20
 */
const paginate = (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  req.pagination = { page, limit, skip };
  next();
};

/**
 * Helper to send paginated response.
 * @param {Response} res
 * @param {Array} data
 * @param {Number} total
 * @param {Object} pagination - { page, limit }
 */
const paginatedResponse = (res, data, total, pagination) => {
  res.json({
    data,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.ceil(total / pagination.limit),
      hasNext: pagination.page * pagination.limit < total,
      hasPrev: pagination.page > 1,
    },
  });
};

module.exports = { paginate, paginatedResponse };
