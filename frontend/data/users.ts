export type DirectoryUser = {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
};

/**
 * Datos de demostración de `/users`. Sustituyen a la futura API mientras el
 * listado no tenga contrato ni endpoint propio.
 */
export const users: DirectoryUser[] = [
  {
    id: 1,
    name: "Administrador",
    email: "admin@my.project",
    emailVerified: true,
    createdAt: "2026-01-15T12:00:00Z",
    updatedAt: "2026-11-20T18:45:00Z",
  },
  {
    id: 2,
    name: "Lucía Ferrer",
    email: "lucia.ferrer@my.project",
    emailVerified: true,
    createdAt: "2026-03-02T09:20:00Z",
    updatedAt: "2026-09-11T15:10:00Z",
  },
  {
    id: 3,
    name: "Marcos Peña",
    email: "marcos.pena@my.project",
    emailVerified: false,
    createdAt: "2026-06-18T16:05:00Z",
    updatedAt: "2026-06-18T16:05:00Z",
  },
  {
    id: 4,
    name: "Sofía Aranda",
    email: "sofia.aranda@my.project",
    emailVerified: true,
    createdAt: "2026-10-01T08:30:00Z",
    updatedAt: "2026-10-27T11:22:00Z",
  },
];
