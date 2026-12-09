import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/Task';

const taskRepository = () => AppDataSource.getRepository(Task);

const formatTask = (task: Task) => ({
  id: task.id,
  title: task.title,
  description: task.description ?? '',
  priority: task.priority,
  status: task.status,
  isDisabled: task.isDisabled,
  dueDate: task.dueDate ?? null,
  assigneeId: task.assigneeId ?? null,
  assignee: task.assignee
    ? {
        id: task.assignee.id,
        name: task.assignee.name,
        email: task.assignee.email,
      }
    : undefined,
});

export const getTasks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const currentUser = (req as any).user;
    const currentUserId = Number(currentUser?.id ?? currentUser?.userId);
    const isAdmin = currentUser?.role?.toLowerCase() === 'admin';

    const tasks = await taskRepository().find({
      where: isAdmin ? {} : { assigneeId: currentUserId },
      relations: { assignee: true },
      order: { id: 'DESC' },
    });

    res.json({
      success: true,
      data: tasks.map(formatTask),
    });
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const currentUser = (req as any).user;
    const currentUserId = Number(currentUser?.id ?? currentUser?.userId);
    const isAdmin = currentUser?.role?.toLowerCase() === 'admin';
    const { title, description, priority, dueDate, assigneeId } = req.body;

    if (!title || typeof title !== 'string' || title.trim().length < 2) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Title is required (2-140 characters).',
        },
      });
      return;
    }

    const assignedUserId =
      isAdmin && assigneeId ? Number(assigneeId) : currentUserId;

    const newTask = taskRepository().create({
      title: title.trim(),
      description: description?.trim() || null,
      priority: ['High', 'Medium', 'Low'].includes(priority) ? priority : 'Medium',
      status: 'Pending',
      isDisabled: false,
      dueDate: dueDate || null,
      assigneeId: assignedUserId,
    });

    const saved = await taskRepository().save(newTask);
    const fullTask = await taskRepository().findOne({
      where: { id: saved.id },
      relations: { assignee: true },
    });

    res.status(201).json({
      success: true,
      data: fullTask ? formatTask(fullTask) : formatTask(saved),
    });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const currentUser = (req as any).user;
    const currentUserId = Number(currentUser?.id ?? currentUser?.userId);
    const isAdmin = currentUser?.role?.toLowerCase() === 'admin';
    const taskId = Number(req.params.id);

    const task = await taskRepository().findOne({
      where: { id: taskId },
      relations: { assignee: true },
    });

    if (!task) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Task not found.' },
      });
      return;
    }

    if (!isAdmin && task.assigneeId !== currentUserId) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You cannot modify this task.' },
      });
      return;
    }

    const { title, description, priority, dueDate, status, isDisabled, assigneeId } = req.body;

    if (title !== undefined) task.title = String(title).trim();
    if (description !== undefined) task.description = description ? String(description).trim() : null;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate || null;
    if (status !== undefined) task.status = status;
    if (typeof isDisabled === 'boolean') task.isDisabled = isDisabled;
    if (isAdmin && assigneeId !== undefined) {
      task.assigneeId = assigneeId ? Number(assigneeId) : null;
    }

    await taskRepository().save(task);
    const updated = await taskRepository().findOne({
      where: { id: task.id },
      relations: { assignee: true },
    });

    res.json({
      success: true,
      data: updated ? formatTask(updated) : formatTask(task),
    });
  } catch (error) {
    next(error);
  }
};