import { cookies } from "next/headers";

export type Lang = "th" | "en";

const th = {
  appName: "ต้นไม้ครอบครัว",
  navFocus: "มุมมองรอบตัว",
  navTree: "ต้นไม้ทั้งหมด",
  navAdmin: "จัดการ",
  login: "เข้าสู่ระบบ",
  logout: "ออกจากระบบ",
  loginTitle: "เข้าสู่ระบบเพื่อดูข้อมูลเต็ม",
  loginHint: "ถ้ายังไม่เข้าสู่ระบบ จะเห็นแค่ชื่อเล่นที่ถูกปิดบังไว้",
  loginGoogle: "เข้าสู่ระบบด้วย Google",
  loginLine: "เข้าสู่ระบบด้วย LINE",
  inviteBanner: "คุณได้รับคำเชิญ กรุณาเข้าสู่ระบบเพื่อรับสิทธิ์เข้าดูข้อมูล",
  pendingBanner: "บัญชีของคุณรอผู้ดูแลอนุมัติ ตอนนี้ยังเห็นข้อมูลแบบปิดบังอยู่",
  maskedBanner: "คุณกำลังดูแบบปิดบังข้อมูล เข้าสู่ระบบเพื่อดูชื่อจริง รูป และวันเกิด",
  notConfigured: "ยังไม่ได้ตั้งค่า Supabase กรุณาดูไฟล์ SETUP.md",
  emptyTree: "ยังไม่มีข้อมูลในต้นไม้",
  pickPerson: "เลือกบุคคลเพื่อดูความสัมพันธ์",
  gen_up3: "บรรพบุรุษ (ทวดขึ้นไป)",
  gen_up2: "ปู่ ย่า ตา ยาย",
  gen_up1: "พ่อ แม่",
  gen_self: "ตัวเอง พี่น้อง และคู่สมรส",
  gen_down1: "ลูก",
  gen_down2: "หลาน",
  gen_down3: "เหลน",
  self: "ตัวเอง",
  sibling: "พี่/น้อง",
  partner: "คู่สมรส",
  nickname: "ชื่อเล่น",
  firstName: "ชื่อ",
  lastName: "นามสกุล",
  gender: "เพศ",
  male: "ชาย",
  female: "หญิง",
  other: "อื่น ๆ",
  unknown: "ไม่ระบุ",
  birthDate: "วันเกิด",
  deathDate: "วันเสียชีวิต",
  isLiving: "ยังมีชีวิตอยู่",
  notes: "บันทึก",
  photo: "รูปโปรไฟล์",
  save: "บันทึก",
  add: "เพิ่ม",
  remove: "ลบ",
  edit: "แก้ไข",
  delete: "ลบบุคคลนี้",
  people: "บุคคล",
  users: "ผู้ใช้",
  addPerson: "เพิ่มบุคคล",
  parents: "พ่อแม่",
  partners: "คู่สมรส",
  children: "ลูก",
  chooseOne: "— เลือก —",
  role: "สิทธิ์",
  linkPerson: "เชื่อมกับบุคคลในต้นไม้",
  allowedEmails: "อีเมลที่อนุมัติล่วงหน้า",
  invites: "ลิงก์เชิญ",
  createInvite: "สร้างลิงก์เชิญ",
  inviteCreated: "คัดลอกลิงก์นี้ส่งทาง LINE (แสดงครั้งเดียว):",
  language: "EN",
  viewDetail: "ดูรายละเอียด",
  born: "เกิด",
  died: "เสียชีวิต",
  forbidden: "คุณไม่มีสิทธิ์เข้าหน้านี้",
} as const;

export type Dict = { [K in keyof typeof th]: string };

const en: Dict = {
  appName: "Family Tree",
  navFocus: "Focus view",
  navTree: "Full tree",
  navAdmin: "Manage",
  login: "Log in",
  logout: "Log out",
  loginTitle: "Log in to see full details",
  loginHint: "Without logging in you only see masked nicknames.",
  loginGoogle: "Continue with Google",
  loginLine: "Continue with LINE",
  inviteBanner: "You have an invitation. Please log in to accept it.",
  pendingBanner: "Your account is waiting for approval. You still see masked data.",
  maskedBanner: "You are viewing masked data. Log in to see names, photos and birthdays.",
  notConfigured: "Supabase is not configured yet. See SETUP.md.",
  emptyTree: "The tree is empty.",
  pickPerson: "Pick a person to see their relatives",
  gen_up3: "Ancestors (great-grandparents and up)",
  gen_up2: "Grandparents",
  gen_up1: "Parents",
  gen_self: "Self, siblings and partners",
  gen_down1: "Children",
  gen_down2: "Grandchildren",
  gen_down3: "Great-grandchildren",
  self: "Self",
  sibling: "Sibling",
  partner: "Partner",
  nickname: "Nickname",
  firstName: "First name",
  lastName: "Last name",
  gender: "Gender",
  male: "Male",
  female: "Female",
  other: "Other",
  unknown: "Unknown",
  birthDate: "Birth date",
  deathDate: "Death date",
  isLiving: "Living",
  notes: "Notes",
  photo: "Profile photo",
  save: "Save",
  add: "Add",
  remove: "Remove",
  edit: "Edit",
  delete: "Delete this person",
  people: "People",
  users: "Users",
  addPerson: "Add person",
  parents: "Parents",
  partners: "Partners",
  children: "Children",
  chooseOne: "— choose —",
  role: "Role",
  linkPerson: "Link to a person in the tree",
  allowedEmails: "Pre-approved emails",
  invites: "Invite links",
  createInvite: "Create invite link",
  inviteCreated: "Copy this link and send it over LINE (shown once):",
  language: "ไทย",
  viewDetail: "View details",
  born: "Born",
  died: "Died",
  forbidden: "You do not have access to this page.",
};

const dicts: Record<Lang, Dict> = { th, en };

export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return store.get("lang")?.value === "en" ? "en" : "th";
}

export async function getDict(): Promise<{ lang: Lang; t: Dict }> {
  const lang = await getLang();
  return { lang, t: dicts[lang] };
}

/** Date-only strings (YYYY-MM-DD). Thai UI shows the Buddhist Era (พ.ศ.). */
export function formatDate(value: string | null | undefined, lang: Lang): string {
  if (!value) return "";
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "th" ? "th-TH-u-ca-buddhist" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}
