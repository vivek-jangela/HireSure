import { createContext, useContext } from 'react';

// { me, go(tab), refresh() (re-mount current view), refreshCount() (alerts badge) }
export const DashCtx = createContext(null);
export const useDash = () => useContext(DashCtx);
