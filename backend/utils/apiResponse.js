// backend/utils/apiResponse.js
const { HTTP_STATUS } = require('./constants');

class ApiResponse {
  static success(res, data = null, message = 'Success', statusCode = HTTP_STATUS.OK) {
    return res.status(statusCode).json({
      success: true,
      statusCode,
      message,
      data,
      timestamp: new Date().toISOString()
    });
  }

  static created(res, data = null, message = 'Resource created successfully') {
    return this.success(res, data, message, HTTP_STATUS.CREATED);
  }

  static noContent(res) {
    return res.status(HTTP_STATUS.NO_CONTENT).json();
  }

  static error(res, message = 'Error occurred', statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, errors = null) {
    const response = {
      success: false,
      statusCode,
      message,
      timestamp: new Date().toISOString()
    };

    if (errors) {
      response.errors = errors;
    }

    return res.status(statusCode).json(response);
  }

  static badRequest(res, message = 'Bad request', errors = null) {
    return this.error(res, message, HTTP_STATUS.BAD_REQUEST, errors);
  }

  static unauthorized(res, message = 'Unauthorized') {
    return this.error(res, message, HTTP_STATUS.UNAUTHORIZED);
  }

  static forbidden(res, message = 'Forbidden') {
    return this.error(res, message, HTTP_STATUS.FORBIDDEN);
  }

  static notFound(res, message = 'Resource not found') {
    return this.error(res, message, HTTP_STATUS.NOT_FOUND);
  }

  static conflict(res, message = 'Conflict occurred', errors = null) {
    return this.error(res, message, HTTP_STATUS.CONFLICT, errors);
  }

  static validationError(res, errors) {
    return this.error(res, 'Validation error', HTTP_STATUS.UNPROCESSABLE_ENTITY, errors);
  }

  static tooManyRequests(res, message = 'Too many requests') {
    return this.error(res, message, HTTP_STATUS.TOO_MANY_REQUESTS);
  }

static paginated(res, data, paginationOrPage, limit, total, message = 'Success') {
  let pagination;

  // New format: pagination object from CaseLawService
  if (
    paginationOrPage &&
    typeof paginationOrPage === 'object'
  ) {
    pagination = paginationOrPage;

    if (typeof limit === 'string') {
      message = limit;
    }

    const page = Number(pagination.page) || 1;
    const pageLimit = Number(pagination.limit) || 20;
    const totalRecords = Number(pagination.total) || 0;
    const totalPages = Math.ceil(totalRecords / pageLimit);

    pagination = {
      page,
      limit: pageLimit,
      total: totalRecords,
      totalPages,
      hasNext: page < totalPages,
      hasPrevious: page > 1
    };
  } else {
    // Existing format used by other modules
    const page = Number(paginationOrPage) || 1;
    const pageLimit = Number(limit) || 20;
    const totalRecords = Number(total) || 0;
    const totalPages = Math.ceil(totalRecords / pageLimit);

    pagination = {
      page,
      limit: pageLimit,
      total: totalRecords,
      totalPages,
      hasNext: page < totalPages,
      hasPrevious: page > 1
    };
  }

  return res.status(HTTP_STATUS.OK).json({
    success: true,
    statusCode: HTTP_STATUS.OK,
    message,
    data,
    pagination,
    timestamp: new Date().toISOString()
  });
}
}

module.exports = ApiResponse;