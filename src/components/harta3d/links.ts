/** The addresses the map opens: the same as the flat map, so the same panels open. */
export const pointHref = (workPointId: string, departmentId: string | null): string =>
  `/consola?punct=${encodeURIComponent(workPointId)}${departmentId ? `&dep=${encodeURIComponent(departmentId)}` : ''}`

/** Back to the whole ground, keeping the department that is picked. */
export const overviewHref = (departmentId: string | null): string => (departmentId ? `/consola?dep=${encodeURIComponent(departmentId)}` : '/consola')

export const postHref = (postId: string): string => `/consola/post/${encodeURIComponent(postId)}`
