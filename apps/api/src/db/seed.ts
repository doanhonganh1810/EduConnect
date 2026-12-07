import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

const teachers = ['Nguyễn Thị Lan','Trần Minh Quân','Lê Hoàng Yến','Phạm Đức Long','Võ Ngọc Mai'];
const parents = ['Nguyễn Thị Hạnh','Trần Văn Bình','Lê Thu Hà','Phạm Minh Anh','Võ Thị Ngọc','Đặng Quốc Bảo','Bùi Thanh Tâm','Hoàng Minh Châu','Đỗ Quang Huy','Nguyễn Hoài An'];
const children = ['Nguyễn Minh Anh','Trần Gia Bảo','Lê Khánh Linh','Phạm Quốc Khánh','Võ Hoàng Nam','Đặng Ngọc Hà','Bùi Minh Khang','Hoàng Thuỳ Dương','Đỗ Nhật Minh','Nguyễn Bảo Ngọc','Lý Tuấn Kiệt','Phan Gia Hân','Trương Anh Thư','Dương Minh Đức','Cao Ngọc Mai'];
const subjects = [['Toán','MATH','#5267e8'],['Ngữ văn','LIT','#f09d55'],['Tiếng Anh','ENG','#29a888'],['Vật lý','PHY','#9a72d8'],['Lịch sử','HIS','#df6b86']];

export async function seed() {
  const client = await pool.connect();
  try {
    const existing = await client.query('SELECT COUNT(*)::int AS count FROM users');
    if (existing.rows[0].count > 0) return;
    await client.query('BEGIN');
    for (const [code, name] of [['admin','Quản trị viên'],['teacher','Giáo viên'],['parent','Phụ huynh'],['student','Học sinh']]) {
      await client.query('INSERT INTO roles(code,name) VALUES($1,$2) ON CONFLICT(code) DO NOTHING', [code,name]);
    }
    for (const [key,value] of [['school_name','THPT Nguyễn Du'],['school_email','contact@nguyendu.edu.vn'],['school_phone','028 3822 0101'],['school_address','116 Nguyễn Du, Quận 1, TP. Hồ Chí Minh'],['current_year','2026–2027']]) await client.query('INSERT INTO school_settings(key,value) VALUES($1,$2) ON CONFLICT(key) DO NOTHING',[key,value]);
    const roleIds = Object.fromEntries((await client.query('SELECT id,code FROM roles')).rows.map((r) => [r.code,r.id])) as Record<string,number>;
    const year = (await client.query("INSERT INTO school_years(name,starts_on,ends_on,is_current) VALUES('2026–2027','2026-09-05','2027-05-31',true) RETURNING id")).rows[0].id as number;
    const semester = (await client.query("INSERT INTO semesters(school_year_id,name,starts_on,ends_on) VALUES($1,'Học kỳ I','2026-09-05','2027-01-15') RETURNING id", [year])).rows[0].id as number;
    const subjectIds: number[] = [];
    for (const [name,code,color] of subjects) subjectIds.push((await client.query('INSERT INTO subjects(name,code,color) VALUES($1,$2,$3) RETURNING id',[name,code,color])).rows[0].id);
    const passwordHash = await bcrypt.hash('EduConnect@123', 10);
    const addUser = async (role: string, email: string, name: string, phone?: string) => (await client.query(
      'INSERT INTO users(role_id,email,password_hash,full_name,phone) VALUES($1,$2,$3,$4,$5) RETURNING id', [roleIds[role],email,passwordHash,name,phone ?? null]
    )).rows[0].id as number;
    await addUser('admin','admin@educonnect.vn','Quản trị viên EduConnect','0901000000');
    const teacherIds: number[] = [];
    const teacherUserIds: number[] = [];
    for (let i=0;i<teachers.length;i++) {
      const uid = await addUser('teacher',`giaovien${i+1}@educonnect.vn`,teachers[i],`090200000${i}`);
      teacherUserIds.push(uid);
      teacherIds.push((await client.query('INSERT INTO teachers(user_id,employee_code,department) VALUES($1,$2,$3) RETURNING id',[uid,`GV${String(i+1).padStart(3,'0')}`,subjects[i][0]])).rows[0].id);
    }
    const classes: number[] = [];
    for (let i=0;i<3;i++) classes.push((await client.query('INSERT INTO classes(name,grade_level,school_year_id,homeroom_teacher_id) VALUES($1,$2,$3,$4) RETURNING id',[`10${i+1}A`,10,year,teacherIds[i]])).rows[0].id);
    for (let t=0;t<teacherIds.length;t++) for (let c=0;c<classes.length;c++) {
      const s = subjectIds[(t+c)%subjectIds.length];
      await client.query('INSERT INTO teacher_classes(teacher_id,class_id,subject_id) VALUES($1,$2,$3)',[teacherIds[t],classes[c],s]);
    }
    const parentIds: number[] = [];
    for (let i=0;i<parents.length;i++) {
      const uid = await addUser('parent',`phuhuynh${i+1}@educonnect.vn`,parents[i],`091200000${i}`);
      parentIds.push((await client.query('INSERT INTO parents(user_id,occupation) VALUES($1,$2) RETURNING id',[uid,['Kế toán','Kỹ sư','Giáo viên','Kinh doanh'][i%4]])).rows[0].id);
    }
    const studentIds: number[] = [];
    for (let i=0;i<children.length;i++) {
      const classId = classes[i%3];
      const code = `HS2026${String(i+1).padStart(3,'0')}`;
      const uid = await addUser('student',`hocsinh${String(i+1).padStart(2,'0')}@educonnect.vn`,children[i]);
      const sid = (await client.query('INSERT INTO students(user_id,student_code,class_id,school_year_id,full_name,date_of_birth,gender,address) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',
        [uid,code,classId,year,children[i],`2010-${String((i%12)+1).padStart(2,'0')}-${String((i%26)+1).padStart(2,'0')}`,i%2?'Nữ':'Nam',`Quận ${i%8+1}, TP. Hồ Chí Minh`])).rows[0].id as number;
      studentIds.push(sid);
      const parentIndex = i < 5 ? i : 5 + ((i-5)%5);
      await client.query('INSERT INTO parent_student(parent_id,student_id,relationship) VALUES($1,$2,$3)',[parentIds[parentIndex],sid,i%3===0?'Mẹ':'Bố']);
      if (i % 5 === 0) await client.query('INSERT INTO parent_student(parent_id,student_id,relationship) VALUES($1,$2,$3)',[parentIds[(parentIndex+1)%parentIds.length],sid,'Người giám hộ']);
      const teacherId = teacherIds[i%teacherIds.length];
      for (let s=0;s<subjectIds.length;s++) for (const [type,score] of [['Thường xuyên',7+(i+s)%4],['Giữa kỳ',7.2+(i+s)%3],['Cuối kỳ',7.5+(i+s)%3]]) {
        await client.query('INSERT INTO scores(student_id,subject_id,teacher_id,semester_id,assessment_type,score,taken_on) VALUES($1,$2,$3,$4,$5,$6,CURRENT_DATE - (($7::int)::text || \' days\')::interval)',[sid,subjectIds[s],teacherId,semester,type,score,20-s]);
      }
      const attendanceStatus = i===2 ? 'Nghỉ có phép' : i===8 ? 'Đi muộn' : 'Có mặt';
      await client.query('INSERT INTO attendance(student_id,class_id,teacher_id,session_date,status) VALUES($1,$2,$3,CURRENT_DATE,$4)',[sid,classId,teacherId,attendanceStatus]);
      await client.query('INSERT INTO attendance(student_id,class_id,teacher_id,session_date,status) VALUES($1,$2,$3,CURRENT_DATE - 1,\'Có mặt\')',[sid,classId,teacherId]);
      await client.query('INSERT INTO comments(student_id,teacher_id,category,body) VALUES($1,$2,$3,$4)',[sid,teacherId,'Học tập',`${children[i].split(' ')[1]} có tinh thần học tập tích cực và chủ động hơn trong giờ học.`]);
    }
    const schoolNotice = (await client.query("INSERT INTO notifications(author_id,title,body,category) VALUES(1,'Chào mừng năm học mới','Nhà trường chúc các em học sinh một năm học mới nhiều niềm vui và thành tích tốt.','Nhà trường') RETURNING id")).rows[0].id;
    const classNotice = (await client.query("INSERT INTO notifications(author_id,class_id,title,body,category) VALUES($1,$2,'Lịch kiểm tra giữa kỳ','Lịch kiểm tra giữa kỳ I đã được cập nhật. Quý phụ huynh vui lòng theo dõi thời khóa biểu.','Học tập') RETURNING id",[teacherUserIds[0],classes[0]])).rows[0].id;
    await client.query('INSERT INTO notification_recipients(notification_id,user_id) SELECT $1,u.id FROM users u WHERE u.role_id IN ($2,$3)',[schoolNotice,roleIds.parent,roleIds.student]);
    await client.query('INSERT INTO notification_recipients(notification_id,user_id) SELECT $1,u.id FROM users u JOIN parents p ON p.user_id=u.id JOIN parent_student ps ON ps.parent_id=p.id JOIN students s ON s.id=ps.student_id WHERE s.class_id=$2',[classNotice,classes[0]]);
    const conversation = (await client.query('INSERT INTO conversations DEFAULT VALUES RETURNING id')).rows[0].id;
    await client.query('INSERT INTO conversation_participants(conversation_id,user_id) VALUES($1,$2),($1,$3)',[conversation,teacherUserIds[0],(await client.query('SELECT user_id FROM parents WHERE id=$1',[parentIds[0]])).rows[0].user_id]);
    await client.query('INSERT INTO messages(conversation_id,sender_id,body) VALUES($1,$2,$3),($1,$4,$5)',[conversation,teacherUserIds[0],'Chào anh/chị, tuần này Minh Anh có tiến bộ tốt trong môn Toán ạ.',(await client.query('SELECT user_id FROM parents WHERE id=$1',[parentIds[0]])).rows[0].user_id,'Cảm ơn cô đã cập nhật tình hình học tập của con.']);
    await client.query('INSERT INTO leave_requests(student_id,parent_id,starts_on,ends_on,reason,status) VALUES($1,$2,CURRENT_DATE + 3,CURRENT_DATE + 3,$3,$4)',[studentIds[0],parentIds[0],'Gia đình có việc riêng','Đang chờ']);
    for (let c=0;c<classes.length;c++) for (let day=1;day<=5;day++) for (let p=1;p<=4;p++) {
      const subjectId = subjectIds[(day+p+c)%subjectIds.length];
      const startsAt=7*60+(p-1)*50;
      const hhmm=(minutes:number)=>`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
      await client.query('INSERT INTO timetables(class_id,subject_id,teacher_id,weekday,period,room,starts_at,ends_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[classes[c],subjectId,teacherIds[(day+p)%teacherIds.length],day,p,`P.${100+c*10+p}`,hhmm(startsAt),hhmm(startsAt+45)]);
    }
    await client.query('INSERT INTO exams(class_id,subject_id,title,exam_at,room) VALUES($1,$2,$3,NOW() + INTERVAL \'10 days\',$4),($5,$6,$7,NOW() + INTERVAL \'14 days\',$8)',[classes[0],subjectIds[0],'Kiểm tra giữa kỳ I',`P.101`,classes[1],subjectIds[1],'Kiểm tra Ngữ văn',`P.111`]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}
