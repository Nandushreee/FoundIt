import { CAMPUS_LOCATIONS, findCampusLocation } from '../config/campusLocations.js';
import { ITEM_CATEGORIES } from '../config/categories.js';
import { ItemReport } from '../models/ItemReport.js';
import { saveItemImage } from '../services/google/storage.service.js';
import { isValidObjectId, sanitizeString } from '../utils/validators.js';

let reportCreatedHook = null;

export function registerReportCreatedHook(fn) {
  reportCreatedHook = fn;
}

function maskPotentialSensitiveNumbers(text, reportType) {
  if (!text || reportType !== 'found') {
    return text;
  }
  // Mask long numeric sequences (e.g. student IDs, card numbers, serial numbers >= 6 digits)
  return text.replace(/\b\d{6,}\b/g, (match) => `${match.slice(0, 2)}****${match.slice(-2)}`);
}

function formatPublicReport(reportDoc, viewer) {
  const isOwner =
    viewer &&
    reportDoc.reporterId &&
    reportDoc.reporterId.toString() === viewer._id.toString();
  const isPrivileged = viewer && (viewer.role === 'staff' || viewer.role === 'admin');
  const includePrivate = Boolean(isOwner || isPrivileged);

  const safe = reportDoc.toSafeObject({ includePrivate });
  if (!includePrivate) {
    safe.description = maskPotentialSensitiveNumbers(safe.description, safe.reportType);
  }
  return safe;
}

export async function createReport(req, res, next) {
  try {
    const reportType = sanitizeString(req.body.reportType, 20).toLowerCase();
    const itemName = sanitizeString(req.body.itemName, 120);
    const category = sanitizeString(req.body.category, 60);
    const description = sanitizeString(req.body.description, 1500);
    const colour = sanitizeString(req.body.colour, 60);
    const brand = sanitizeString(req.body.brand, 80);
    const locationZone = sanitizeString(req.body.locationZone || req.body.location, 100);
    const locationDetails = sanitizeString(req.body.locationDetails, 200);
    const privateCharacteristics = sanitizeString(req.body.privateCharacteristics, 1000);
    const eventDateRaw = req.body.eventDate;

    if (!['lost', 'found'].includes(reportType)) {
      return res.status(400).json({
        success: false,
        message: 'reportType must be either "lost" or "found".',
      });
    }

    if (!itemName || itemName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Item name must be at least 2 characters.',
      });
    }

    if (!ITEM_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid item category.',
      });
    }

    if (!description || description.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Description must be at least 10 characters.',
      });
    }

    if (!locationZone) {
      return res.status(400).json({
        success: false,
        message: 'Campus location is required.',
      });
    }

    const parsedDate = eventDateRaw ? new Date(eventDateRaw) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid approximate date and time.',
      });
    }

    const matchedZone = findCampusLocation(locationZone);
    const locationObj = {
      zone: matchedZone ? matchedZone.label : locationZone,
      details: locationDetails,
      coordinates: matchedZone
        ? { lat: matchedZone.lat, lng: matchedZone.lng }
        : { lat: CAMPUS_LOCATIONS[0].lat, lng: CAMPUS_LOCATIONS[0].lng },
    };

    const uploaded = await saveItemImage(req.file);

    const report = await ItemReport.create({
      reporterId: req.user._id,
      reportType,
      itemName,
      category,
      description,
      colour,
      brand,
      imageUrl: uploaded.imageUrl,
      imageStorageProvider: uploaded.provider,
      location: locationObj,
      eventDate: parsedDate,
      privateCharacteristics,
    });

    let aiSummary = { status: 'queued', matchesFound: 0 };
    if (reportCreatedHook) {
      try {
        aiSummary = await reportCreatedHook(report, req.file?.buffer || null, req.file?.mimetype || null);
      } catch (err) {
        aiSummary = { status: 'fallback_deferred', matchesFound: 0, error: err.message };
      }
    }

    const refreshed = await ItemReport.findById(report._id).select('+privateCharacteristics');

    return res.status(201).json({
      success: true,
      message: `${reportType === 'lost' ? 'Lost' : 'Found'} item report submitted successfully.`,
      report: refreshed.toSafeObject({ includePrivate: true }),
      aiWorkflow: aiSummary,
    });
  } catch (error) {
    return next(error);
  }
}

export async function browseReports(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const query = {
      isSuspicious: false,
      status: { $ne: 'flagged' },
    };

    if (req.query.reportType && ['lost', 'found'].includes(req.query.reportType)) {
      query.reportType = req.query.reportType;
    }

    if (req.query.category && ITEM_CATEGORIES.includes(req.query.category)) {
      query.category = req.query.category;
    }

    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status;
    }

    if (req.query.location) {
      const loc = sanitizeString(req.query.location, 100);
      query['location.zone'] = { $regex: loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }

    if (req.query.dateFrom || req.query.dateTo) {
      query.eventDate = {};
      if (req.query.dateFrom) {
        const from = new Date(req.query.dateFrom);
        if (!Number.isNaN(from.getTime())) query.eventDate.$gte = from;
      }
      if (req.query.dateTo) {
        const to = new Date(req.query.dateTo);
        if (!Number.isNaN(to.getTime())) {
          to.setHours(23, 59, 59, 999);
          query.eventDate.$lte = to;
        }
      }
      if (Object.keys(query.eventDate).length === 0) {
        delete query.eventDate;
      }
    }

    if (req.query.q) {
      const term = sanitizeString(req.query.q, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { itemName: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
        { brand: { $regex: term, $options: 'i' } },
        { colour: { $regex: term, $options: 'i' } },
        { 'location.zone': { $regex: term, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      ItemReport.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      ItemReport.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      reports: items.map((doc) => formatPublicReport(doc, req.user)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyReports(req, res, next) {
  try {
    const query = { reporterId: req.user._id };
    if (req.query.reportType && ['lost', 'found'].includes(req.query.reportType)) {
      query.reportType = req.query.reportType;
    }
    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status;
    }

    const reports = await ItemReport.find(query)
      .select('+privateCharacteristics')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      reports: reports.map((doc) => doc.toSafeObject({ includePrivate: true })),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getReportById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid report ID.',
      });
    }

    const report = await ItemReport.findById(id).select('+privateCharacteristics');
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Item report not found.',
      });
    }

    const isPrivileged = req.user && (req.user.role === 'staff' || req.user.role === 'admin');
    if (report.isSuspicious && !isPrivileged && report.reporterId.toString() !== req.user?._id?.toString()) {
      return res.status(404).json({
        success: false,
        message: 'Item report not found.',
      });
    }

    return res.status(200).json({
      success: true,
      report: formatPublicReport(report, req.user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateReportStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid report ID.' });
    }

    const report = await ItemReport.findById(id).select('+privateCharacteristics');
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    const isOwner = report.reporterId.toString() === req.user._id.toString();
    const isPrivileged = req.user.role === 'staff' || req.user.role === 'admin';

    if (!isOwner && !isPrivileged) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to modify this report.',
      });
    }

    const nextStatus = sanitizeString(req.body.status, 40);
    if (isOwner && !isPrivileged && !['closed', 'open'].includes(nextStatus)) {
      return res.status(403).json({
        success: false,
        message: 'Reporters may only close or reopen their own reports.',
      });
    }

    if (nextStatus) {
      report.status = nextStatus;
    }

    await report.save();
    return res.status(200).json({
      success: true,
      report: report.toSafeObject({ includePrivate: true }),
    });
  } catch (error) {
    return next(error);
  }
}
