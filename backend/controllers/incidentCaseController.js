// backend/controllers/incidentCaseController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const incidentCaseService = require('../services/incidentCaseService');

class IncidentCaseController {
  /**
   * Create a new incident case
   * POST /api/v1/incidents
   */
  async createIncident(req, res, next) {
    try {
      const {
        title,
        description,
        incidentType,
        severity,
        organization,
        affectedSystems,
        incidentDate,
        discoveredDate,
        reportedDate,
        tags,
        priority,
        source,
        detectionMethod
      } = req.body;

      // Validate required fields
      if (!title) {
        return ApiResponse.badRequest(res, 'Title is required');
      }
      if (!description) {
        return ApiResponse.badRequest(res, 'Description is required');
      }
      if (!incidentType) {
        return ApiResponse.badRequest(res, 'Incident type is required');
      }
      if (!incidentDate) {
        return ApiResponse.badRequest(res, 'Incident date is required');
      }
      if (!discoveredDate) {
        return ApiResponse.badRequest(res, 'Discovery date is required');
      }

      const incident = await incidentCaseService.createIncident({
        title,
        description,
        incidentType,
        severity,
        organization,
        affectedSystems,
        incidentDate,
        discoveredDate,
        reportedDate,
        tags,
        priority,
        source,
        detectionMethod
      }, req.userId);

      return ApiResponse.created(res, incident, 'Incident created successfully');
    } catch (error) {
      logger.error(`Create incident error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get incident by ID
   * GET /api/v1/incidents/:id
   */
  async getIncident(req, res, next) {
    try {
      const { id } = req.params;
      const incident = await incidentCaseService.getIncident(id);

      if (!incident) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, incident, 'Incident retrieved successfully');
    } catch (error) {
      logger.error(`Get incident error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get incident by case ID
   * GET /api/v1/incidents/case/:caseId
   */
  async getIncidentByCaseId(req, res, next) {
    try {
      const { caseId } = req.params;
      const incident = await incidentCaseService.getIncidentByCaseId(caseId);

      if (!incident) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, incident, 'Incident retrieved successfully');
    } catch (error) {
      logger.error(`Get incident by case ID error: ${error.message}`);
      next(error);
    }
  }

  /**
   * List incidents with filters
   * GET /api/v1/incidents
   */
  async listIncidents(req, res, next) {
    try {
      const {
        limit = 20,
        page = 1,
        status,
        severity,
        incidentType,
        assignedTo,
        organizationName,
        search,
        fromDate,
        toDate,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = req.query;

      const result = await incidentCaseService.listIncidents({
        limit: parseInt(limit),
        page: parseInt(page),
        status,
        severity,
        incidentType,
        assignedTo,
        organizationName,
        search,
        fromDate,
        toDate,
        sortBy,
        sortOrder
      });

      return ApiResponse.paginated(
        res,
        result.incidents,
        result.pagination,
        'Incidents retrieved successfully'
      );
    } catch (error) {
      logger.error(`List incidents error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update incident
   * PUT /api/v1/incidents/:id
   */
  async updateIncident(req, res, next) {
    try {
      const { id } = req.params;
      const incident = await incidentCaseService.updateIncident(id, req.body, req.userId);

      if (!incident) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, incident, 'Incident updated successfully');
    } catch (error) {
      logger.error(`Update incident error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update incident status
   * PUT /api/v1/incidents/:id/status
   */
  async updateStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;

      if (!status) {
        return ApiResponse.badRequest(res, 'Status is required');
      }

      const incident = await incidentCaseService.updateStatus(id, status, req.userId, notes);

      if (!incident) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, incident, 'Incident status updated successfully');
    } catch (error) {
      logger.error(`Update status error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update incident severity
   * PUT /api/v1/incidents/:id/severity
   */
  async updateSeverity(req, res, next) {
    try {
      const { id } = req.params;
      const { severity } = req.body;

      if (!severity) {
        return ApiResponse.badRequest(res, 'Severity is required');
      }

      const incident = await incidentCaseService.updateSeverity(id, severity, req.userId);

      if (!incident) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, incident, 'Incident severity updated successfully');
    } catch (error) {
      logger.error(`Update severity error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Assign incident to a user
   * PUT /api/v1/incidents/:id/assign
   */
  async assignIncident(req, res, next) {
    try {
      const { id } = req.params;
      const { assignedTo } = req.body;

      if (!assignedTo) {
        return ApiResponse.badRequest(res, 'Assigned user ID is required');
      }

      const incident = await incidentCaseService.assignIncident(id, assignedTo, req.userId);

      if (!incident) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, incident, 'Incident assigned successfully');
    } catch (error) {
      logger.error(`Assign incident error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Add team member to incident
   * POST /api/v1/incidents/:id/team
   */
  async addTeamMember(req, res, next) {
    try {
      const { id } = req.params;
      const { userId, role } = req.body;

      if (!userId) {
        return ApiResponse.badRequest(res, 'User ID is required');
      }
      if (!role) {
        return ApiResponse.badRequest(res, 'Role is required');
      }

      const incident = await incidentCaseService.addTeamMember(id, userId, role, req.userId);

      if (!incident) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, incident, 'Team member added successfully');
    } catch (error) {
      logger.error(`Add team member error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Remove team member from incident
   * DELETE /api/v1/incidents/:id/team/:userId
   */
  async removeTeamMember(req, res, next) {
    try {
      const { id, userId } = req.params;
      const incident = await incidentCaseService.removeTeamMember(id, userId, req.userId);

      if (!incident) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, incident, 'Team member removed successfully');
    } catch (error) {
      logger.error(`Remove team member error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get incident timeline
   * GET /api/v1/incidents/:id/timeline
   */
  async getTimeline(req, res, next) {
    try {
      const { id } = req.params;
      const timeline = await incidentCaseService.getTimeline(id);

      if (!timeline) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, timeline, 'Incident timeline retrieved successfully');
    } catch (error) {
      logger.error(`Get timeline error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete incident
   * DELETE /api/v1/incidents/:id
   */
  async deleteIncident(req, res, next) {
    try {
      const { id } = req.params;
      const incident = await incidentCaseService.deleteIncident(id, req.userId);

      if (!incident) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, null, 'Incident deleted successfully');
    } catch (error) {
      logger.error(`Delete incident error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get incident statistics
   * GET /api/v1/incidents/stats
   */
  async getStats(req, res, next) {
    try {
      const stats = await incidentCaseService.getStats(req.userId);
      return ApiResponse.success(res, stats, 'Incident statistics retrieved successfully');
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new IncidentCaseController();