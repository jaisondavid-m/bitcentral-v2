import { createContext, useContext } from "react";

const PersistentAdLayoutContext = createContext(false);

export function PersistentAdLayoutProvider({ children }) {
  return (
    <PersistentAdLayoutContext.Provider value={true}>
      {children}
    </PersistentAdLayoutContext.Provider>
  );
}

export function useHasPersistentAdLayout() {
  return useContext(PersistentAdLayoutContext);
}
