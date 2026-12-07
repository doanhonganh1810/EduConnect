import type { NextFunction, Request, Response } from 'express';
import type { RequestHandler } from 'express';
import { ZodError } from 'zod';
import { pool } from './db/pool.js';

export const route = (fn: (req: Request,res: Response,next: NextFunction) => Promise<unknown>): RequestHandler => (req,res,next) => { void fn(req,res,next).catch(next); };
export function fail(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) return res.status(400).json({ message: 'Vui lòng kiểm tra lại thông tin nhập.', errors: error.flatten().fieldErrors });
  console.error(error);
  return res.status(500).json({ message: 'Đã xảy ra lỗi. Vui lòng thử lại sau.' });
}
export async function audit(userId: number, action: string, entity: string, entityId?: string | number, details: object = {}) {
  await pool.query('INSERT INTO audit_logs(user_id,action,entity,entity_id,details) VALUES($1,$2,$3,$4,$5)',[userId,action,entity,entityId == null ? null : String(entityId),JSON.stringify(details)]);
}
export async function scopedStudentIds(user: NonNullable<Request['user']>, permission?: 'can_view_grades' | 'can_view_attendance'): Promise<number[] | null> {
  if (user.role === 'admin') return null;
  if (user.role === 'teacher') return (await pool.query('SELECT DISTINCT s.id FROM students s JOIN teacher_classes tc ON tc.class_id=s.class_id JOIN teachers t ON t.id=tc.teacher_id WHERE t.user_id=$1',[user.id])).rows.map((r) => r.id);
  if (user.role === 'parent') return (await pool.query(`SELECT student_id AS id FROM parent_student WHERE parent_id=$1 ${permission ? `AND ${permission}=TRUE` : ''}`,[user.parentId])).rows.map((r) => r.id);
  return user.studentId ? [user.studentId] : [];
}
