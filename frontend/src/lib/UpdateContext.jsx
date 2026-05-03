import { createContext, useContext, useState, useCallback } from "react";

const UpdateContext = createContext({
  updatedNodeKeys: new Set(),
  affectedNodeKeys: new Set(),
  modifiedFiles: [],
  setUpdateHighlights: () => {},
  clearHighlights: () => {},
});

export function UpdateProvider({ children }) {
  const [updatedNodeKeys, setUpdatedNodeKeys] = useState(new Set());
  const [affectedNodeKeys, setAffectedNodeKeys] = useState(new Set());
  const [modifiedFiles, setModifiedFiles] = useState([]);

  const setUpdateHighlights = useCallback((updated, affected, files) => {
    setUpdatedNodeKeys(new Set(updated || []));
    setAffectedNodeKeys(new Set(affected || []));
    setModifiedFiles(files || []);
  }, []);

  const clearHighlights = useCallback(() => {
    setUpdatedNodeKeys(new Set());
    setAffectedNodeKeys(new Set());
    setModifiedFiles([]);
  }, []);

  return (
    <UpdateContext.Provider
      value={{
        updatedNodeKeys,
        affectedNodeKeys,
        modifiedFiles,
        setUpdateHighlights,
        clearHighlights,
      }}
    >
      {children}
    </UpdateContext.Provider>
  );
}

export function useUpdateContext() {
  return useContext(UpdateContext);
}

export default UpdateContext;
