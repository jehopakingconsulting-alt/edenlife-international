function field(source: FormData, name: string, max: number, required = false): string | null {
  const raw = source.get(name);
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (value.length > max || (required && !value)) return null;
  return value;
}
export function profileInput(form: FormData) {
  const first_name = field(form,"first_name",80,true), last_name = field(form,"last_name",80,true);
  const phone = field(form,"phone",40), city = field(form,"city",100), country = field(form,"country",100);
  if ([first_name,last_name,phone,city,country].some(v=>v===null)) return null;
  return {first_name,last_name,phone,city,country};
}
export function draftInput(form: FormData) {
  const project_id=field(form,"project_id",36,true), title=field(form,"title",160,true), body=field(form,"body",10000,true);
  if (!project_id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(project_id) || !title || !body) return null;
  return {project_id,title,body};
}
