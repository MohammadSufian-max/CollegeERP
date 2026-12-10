
import { Response } from 'express'
import { AppDataSource } from '../config/database'
import { StudyMaterial } from '../entities/StudyMaterial'
import { FacultySubject } from '../entities/FacultySubject'
import { AuthRequest } from '../middleware/authMiddleware'

export const uploadStudyMaterial = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const facultyId = req.user!.id
    const { title, description, subjectId } = req.body

    const parsedSubjectId = Number(subjectId)

    if (
      !title ||
      typeof title !== 'string' ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: 'A valid title (maximum 150 characters) is required',
      })
    }

    if (!Number.isInteger(parsedSubjectId) || parsedSubjectId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'A valid subjectId is required',
      })
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a file to upload',
      })
    }

    const assignment = await AppDataSource
      .getRepository(FacultySubject)
      .findOne({
        where: {
          facultyId,
          subjectId: parsedSubjectId,
        },
      })

    if (!assignment) {
      return res.status(403).json({
        success: false,
        message: 'You are not assigned to this subject',
      })
    }

    const materialRepository =
      AppDataSource.getRepository(StudyMaterial)

    const material = materialRepository.create({
      title: title.trim(),
      description:
        typeof description === 'string' && description.trim()
          ? description.trim()
          : null,
      fileName: req.file.originalname.replace(/[\r\n]/g, ''),
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      fileData: req.file.buffer,
      facultyId,
      subjectId: parsedSubjectId,
    })

    await materialRepository.save(material)

    return res.status(201).json({
      success: true,
      message: 'Study material uploaded successfully',
      material: {
        id: material.id,
        title: material.title,
        description: material.description,
        fileName: material.fileName,
        mimeType: material.mimeType,
        fileSize: material.fileSize,
        subjectId: material.subjectId,
        createdAt: material.createdAt,
      },
    })
  } catch (error) {
    console.error('Upload study material error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to upload study material',
    })
  }
}

export const getMyStudyMaterials = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const materials = await AppDataSource
      .getRepository(StudyMaterial)
      .find({
        where: {
          facultyId: req.user!.id,
        },
        relations: {
          subject: true,
        },
        select: {
          id: true,
          title: true,
          description: true,
          fileName: true,
          mimeType: true,
          fileSize: true,
          subjectId: true,
          facultyId: true,
          createdAt: true,
          subject: {
            id: true,
            name: true,
            code: true,
            semester: true,
          },
        },
        order: {
          createdAt: 'DESC',
        },
      })

    return res.status(200).json({
      success: true,
      count: materials.length,
      materials,
    })
  } catch (error) {
    console.error('Get study materials error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch study materials',
    })
  }
}

export const deleteStudyMaterial = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const materialId = Number(req.params.id)

    if (!Number.isInteger(materialId) || materialId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid material ID',
      })
    }

    const repository = AppDataSource.getRepository(StudyMaterial)

    const material = await repository.findOne({
      where: {
        id: materialId,
        facultyId: req.user!.id,
      },
    })

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Study material not found',
      })
    }

    await repository.remove(material)

    return res.status(200).json({
      success: true,
      message: 'Study material deleted successfully',
    })
  } catch (error) {
    console.error('Delete study material error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to delete study material',
    })
  }
}
