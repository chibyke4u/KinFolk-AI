import React, { createContext, useContext, useEffect, useState } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';

type Person = {
  id: string;
  name: string;
  photo?: string;
  birthYear?: string;
  parents?: string[];
  children?: string[];
  spouse?: string;
  addedBy: string;
};

type FamilyContextType = {
  familyTree: Person[];
  addPerson: (person: Omit<Person, 'id' | 'addedBy'>) => Promise<void>;
  deletePerson: (id: string) => Promise<void>;
  loading: boolean;
};

const FamilyContext = createContext<FamilyContextType | null>(null);

export function FamilyProvider({ children }: { children: React.ReactNode }) {
  const [familyTree, setFamilyTree] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const q = collection(db, 'family');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Person));
      setFamilyTree(data);
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  const addPerson = async (personData: Omit<Person, 'id' | 'addedBy'>) => {
    if (!user) return;
    await addDoc(collection(db, 'family'), {
      ...personData,
      addedBy: user.uid
    });
  };

  const deletePerson = async (id: string) => {
    if (!user || user.role !== 'admin') {
      alert("Only admins can delete");
      return;
    }
    await deleteDoc(doc(db, 'family', id));
  };

  return (
    <FamilyContext.Provider value={{ familyTree, addPerson, deletePerson, loading }}>
      {children}
    </FamilyContext.Provider>
  );
}

export const useFamily = () => {
  const context = useContext(FamilyContext);
  if (!context) throw new Error('useFamily must be used within FamilyProvider');
  return context;
};