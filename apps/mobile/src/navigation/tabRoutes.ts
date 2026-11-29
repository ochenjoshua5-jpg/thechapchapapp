export const TAB_ROUTES = [
  { name: 'index', label: 'Home' },
  { name: 'discover', label: 'Discover' },
  { name: 'mukwanos', label: 'Mukwanos' },
  { name: 'chats', label: 'Chats' },
  { name: 'my-space', label: 'My Space' },
] as const;

export const TAB_BACK_BEHAVIOR = 'initialRoute' as const;

export type TabRouteName = (typeof TAB_ROUTES)[number]['name'];
export type TabLabel = (typeof TAB_ROUTES)[number]['label'];
