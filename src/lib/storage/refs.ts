const REF = /^db:([0-9a-f]{24})$/;
export const makeRef = (id: string) => `db:${id}`;
export const parseRef = (ref: string | null | undefined): string | null => REF.exec(ref ?? "")?.[1] ?? null;
