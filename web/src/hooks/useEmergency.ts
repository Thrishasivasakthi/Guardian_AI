import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { emergencyApi } from '../services/api';
import type { EmergencyResponse, EmergencyContact } from '../types';

interface EmergencyState {
  activeEmergency: EmergencyResponse | null;
  contacts: EmergencyContact[];
  history: EmergencyResponse[];
  isLoading: boolean;
  error: string | null;
}

export const useEmergency = () => {
  const [state, setState] = useState<EmergencyState>({
    activeEmergency: null,
    contacts: [],
    history: [],
    isLoading: false,
    error: null,
  });

  const triggerEmergency = useCallback(async (latitude: number, longitude: number) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const emergency = await emergencyApi.triggerEmergency(latitude, longitude);
      setState((prev) => ({
        ...prev,
        activeEmergency: emergency,
        isLoading: false,
        history: [emergency, ...prev.history],
      }));
      toast.success('Emergency triggered! Help is on the way.', { duration: 10000 });
      return emergency;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to trigger emergency';
      setState((prev) => ({ ...prev, isLoading: false, error: message }));
      toast.error(message);
      return null;
    }
  }, []);

  const cancelEmergency = useCallback(async (id: string) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const updated = await emergencyApi.cancelEmergency(id);
      setState((prev) => ({
        ...prev,
        activeEmergency: null,
        isLoading: false,
        history: prev.history.map((e) => (e.id === id ? updated : e)),
      }));
      toast.success('Emergency cancelled');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to cancel emergency';
      setState((prev) => ({ ...prev, isLoading: false, error: message }));
      toast.error(message);
    }
  }, []);

  const loadContacts = useCallback(async () => {
    try {
      const contacts = await emergencyApi.getEmergencyContacts();
      setState((prev) => ({ ...prev, contacts }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to load contacts',
      }));
    }
  }, []);

  const addContact = useCallback(async (contact: Omit<EmergencyContact, 'id'>) => {
    try {
      const newContact = await emergencyApi.addEmergencyContact(contact);
      setState((prev) => ({ ...prev, contacts: [...prev.contacts, newContact] }));
      toast.success('Contact added');
      return newContact;
    } catch (error) {
      toast.error('Failed to add contact');
      return null;
    }
  }, []);

  const updateContact = useCallback(async (id: string, contact: Partial<EmergencyContact>) => {
    try {
      const updated = await emergencyApi.updateEmergencyContact(id, contact);
      setState((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) => (c.id === id ? updated : c)),
      }));
      toast.success('Contact updated');
    } catch (error) {
      toast.error('Failed to update contact');
    }
  }, []);

  const deleteContact = useCallback(async (id: string) => {
    try {
      await emergencyApi.deleteEmergencyContact(id);
      setState((prev) => ({
        ...prev,
        contacts: prev.contacts.filter((c) => c.id !== id),
      }));
      toast.success('Contact deleted');
    } catch (error) {
      toast.error('Failed to delete contact');
    }
  }, []);

  const loadActiveEmergency = useCallback(async () => {
    try {
      const active = await emergencyApi.getActiveEmergency();
      setState((prev) => ({ ...prev, activeEmergency: active || null }));
    } catch {
      setState((prev) => ({ ...prev, activeEmergency: null }));
    }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const history = await emergencyApi.getEmergencyHistory();
      setState((prev) => ({ ...prev, history: Array.isArray(history) ? history : [] }));
    } catch {
      setState((prev) => ({ ...prev, history: [] }));
    }
  }, []);

  return {
    ...state,
    triggerEmergency,
    cancelEmergency,
    loadContacts,
    addContact,
    updateContact,
    deleteContact,
    loadActiveEmergency,
    loadHistory,
  };
};
