import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { AuthRequest } from '../types';

export class CertificateController {
  static async generate(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { courseId } = req.params;
      const userId = req.user!.userId;

      // Check enrollment completion
      const enrollment = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId } },
      });

      if (!enrollment) {
        sendError(res, 'Not enrolled in this course.', 404);
        return;
      }

      if (enrollment.status !== 'COMPLETED' && enrollment.progressPct < 100) {
        sendError(res, 'Course not yet completed.', 400);
        return;
      }

      // Check if certificate already exists
      const existing = await prisma.certificate.findUnique({
        where: { userId_courseId: { userId, courseId } },
      });

      if (existing) {
        sendSuccess(res, existing, 'Certificate already issued.');
        return;
      }

      // Fetch user and course info
      const [user, course] = await Promise.all([
        prisma.user.findUnique({ where: { id: userId } }),
        prisma.course.findUnique({
          where: { id: courseId },
          include: { instructor: { select: { name: true } } },
        }),
      ]);

      if (!user || !course) {
        sendError(res, 'User or course not found.', 404);
        return;
      }

      // Generate certificate PDF
      const certificateNo = `NL-${Date.now()}-${uuidv4().slice(0, 6).toUpperCase()}`;
      const certsDir = path.resolve('./certificates');
      if (!fs.existsSync(certsDir)) {
        fs.mkdirSync(certsDir, { recursive: true });
      }

      const filePath = path.join(certsDir, `${certificateNo}.pdf`);

      await new Promise<void>((resolve, reject) => {
        const doc = new PDFDocument({
          size: 'A4',
          layout: 'landscape',
          margins: { top: 50, bottom: 50, left: 60, right: 60 },
        });

        const stream = fs.createWriteStream(filePath);
        doc.pipe(stream);

        // Certificate design
        // Border
        doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40)
          .lineWidth(3)
          .strokeColor('#1a365d')
          .stroke();

        doc.rect(30, 30, doc.page.width - 60, doc.page.height - 60)
          .lineWidth(1)
          .strokeColor('#2b6cb0')
          .stroke();

        // Header
        doc.fontSize(16)
          .fillColor('#2b6cb0')
          .text('NEXLEARN', 0, 60, { align: 'center' });

        doc.moveDown(0.5);
        doc.fontSize(32)
          .fillColor('#1a365d')
          .text('Certificate of Completion', { align: 'center' });

        doc.moveDown(0.5);
        doc.fontSize(14)
          .fillColor('#4a5568')
          .text('This is to certify that', { align: 'center' });

        doc.moveDown(0.5);
        doc.fontSize(28)
          .fillColor('#1a365d')
          .text(user.name, { align: 'center' });

        doc.moveDown(0.5);
        doc.fontSize(14)
          .fillColor('#4a5568')
          .text('has successfully completed the course', { align: 'center' });

        doc.moveDown(0.5);
        doc.fontSize(22)
          .fillColor('#2b6cb0')
          .text(course.title, { align: 'center' });

        doc.moveDown(0.5);
        doc.fontSize(12)
          .fillColor('#4a5568')
          .text(`Instructor: ${course.instructor.name}`, { align: 'center' });

        doc.moveDown(0.3);
        doc.fontSize(12)
          .text(`Date: ${new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}`, { align: 'center' });

        doc.moveDown(0.3);
        doc.fontSize(10)
          .fillColor('#718096')
          .text(`Certificate No: ${certificateNo}`, { align: 'center' });

        // Signature lines
        const y = doc.page.height - 120;
        doc.moveTo(150, y).lineTo(350, y).stroke();
        doc.fontSize(10).fillColor('#4a5568').text('Student', 200, y + 5, { align: 'left' });

        doc.moveTo(doc.page.width - 350, y).lineTo(doc.page.width - 150, y).stroke();
        doc.text('Instructor', doc.page.width - 300, y + 5, { align: 'left' });

        doc.end();

        stream.on('finish', resolve);
        stream.on('error', reject);
      });

      const certificate = await prisma.certificate.create({
        data: {
          certificateNo,
          certificateUrl: `/certificates/${certificateNo}.pdf`,
          userId,
          courseId,
        },
      });

      sendSuccess(res, certificate, 'Certificate generated successfully.', 201);
    } catch (error) {
      console.error('Generate certificate error:', error);
      sendError(res, 'Failed to generate certificate.');
    }
  }

  static async download(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const certificate = await prisma.certificate.findUnique({
        where: { id },
      });

      if (!certificate) {
        sendError(res, 'Certificate not found.', 404);
        return;
      }

      if (certificate.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        sendError(res, 'Not authorized.', 403);
        return;
      }

      const filePath = path.resolve(`.${certificate.certificateUrl}`);
      if (!fs.existsSync(filePath)) {
        sendError(res, 'Certificate file not found.', 404);
        return;
      }

      res.download(filePath);
    } catch (error) {
      console.error('Download certificate error:', error);
      sendError(res, 'Failed to download certificate.');
    }
  }

  static async getMyCertificates(req: AuthRequest, res: Response): Promise<void> {
    try {
      const certificates = await prisma.certificate.findMany({
        where: { userId: req.user!.userId },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              thumbnail: true,
              instructor: { select: { name: true } },
            },
          },
        },
        orderBy: { issuedAt: 'desc' },
      });

      sendSuccess(res, certificates);
    } catch (error) {
      console.error('GetMyCertificates error:', error);
      sendError(res, 'Failed to fetch certificates.');
    }
  }
}
