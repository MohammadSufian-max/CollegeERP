import { Request, Response, NextFunction } from 'express'
import multer from 'multer'
import path from 'path'

const allowedExtensions = [
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
]

const allowedMimeTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]

const storage = multer.memoryStorage()

const fileFilter: multer.Options['fileFilter'] = (
  req,
  file,
  callback
) => {
  const extension = path.extname(file.originalname).toLowerCase()

  if (
    allowedExtensions.includes(extension) &&
    allowedMimeTypes.includes(file.mimetype)
  ) {
    return callback(null, true)
  }

  callback(new Error('Only PDF, DOC, DOCX, PPT and PPTX files are allowed'))
}

export const uploadMaterial = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
})

export const handleMaterialUpload = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  uploadMaterial.single('file')(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      return res.status(400).json({
        success: false,
        message:
          error.code === 'LIMIT_FILE_SIZE'
            ? 'File size must not exceed 10 MB'
            : error.message,
      })
    }

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Invalid file',
      })
    }

    next()
  })
}