import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { createEmptyCV } from '../lib/defaultCV';
import { useAuth } from './AuthContext';

const CareerContext = createContext(null);

export function CareerProvider({ children }) {
  const { user } = useAuth();

  const [resumes, setResumes] = useState([]);
  const [activeResumeId, setActiveResumeId] = useState(null);
  const [resumeTitle, setResumeTitle] = useState('My Professional CV');
  const [selectedTemplate, setSelectedTemplate] = useState('editorial-emerald-brush');
  const [customTemplateConfig, setCustomTemplateConfig] = useState(null);
  const [cvData, setCvData] = useState(() => createEmptyCV());

  const [latestAtsResult, setLatestAtsResult] = useState(null);
  const [roadmaps, setRoadmaps] = useState([]);
  const [activeRoadmap, setActiveRoadmap] = useState(null);
  const [targetRole, setTargetRole] = useState('');
  const [dbError, setDbError] = useState(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    if (!user) {
      setResumes([]);
      setRoadmaps([]);
      setActiveResumeId(null);
      setLatestAtsResult(null);
      setActiveRoadmap(null);
      return;
    }

    setLoadingWorkspace(true);
    setDbError(null);
    try {
      const [{ data: resumeRows, error: resErr }, { data: roadmapRows, error: roadErr }] = await Promise.all([
        supabase.from('resumes').select('*').eq('user_id', user.id).order('updated_at', { ascending: false }),
        supabase.from('roadmaps').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      ]);

      if (resErr) throw resErr;
      if (roadErr) throw roadErr;

      const safeResumes = resumeRows || [];
      setResumes(safeResumes);

      if (safeResumes.length > 0) {
        const primary = safeResumes.find((r) => r.is_primary) || safeResumes[0];
        setActiveResumeId(primary.id);
        setResumeTitle(primary.title || 'My Professional CV');
        setSelectedTemplate(primary.template || 'classic');
        if (primary.cv_data && Object.keys(primary.cv_data).length > 0) {
          setCvData(primary.cv_data);
          if (primary.cv_data._customTemplate) {
            setCustomTemplateConfig(primary.cv_data._customTemplate);
          }
          if (primary.cv_data.personalInfo?.jobTitle) {
            setTargetRole((prev) => prev || primary.cv_data.personalInfo.jobTitle);
          }
        }
        if (primary.ats_feedback) {
          setLatestAtsResult(primary.ats_feedback);
        }
      } else {
        const fullName = user.user_metadata?.full_name || '';
        setCvData(createEmptyCV(user.email || '', fullName));
      }

      const safeRoadmaps = roadmapRows || [];
      setRoadmaps(safeRoadmaps);
      if (safeRoadmaps.length > 0) {
        setActiveRoadmap(safeRoadmaps[0]);
        setTargetRole((prev) => prev || safeRoadmaps[0].target_role || '');
      }
    } catch (err) {
      setDbError(err.message || 'Unable to load saved data from Supabase. Make sure schema.sql has been executed.');
    } finally {
      setLoadingWorkspace(false);
    }
  }, [user]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const saveResumeToCloud = async (overrideTitle, overrideTemplate, overrideData) => {
    if (!user) throw new Error('You must be signed in to save your CV.');

    const chosenTpl = overrideTemplate ?? selectedTemplate;
    const baseData = overrideData ?? cvData;
    const dataToStore =
      customTemplateConfig && chosenTpl === customTemplateConfig.id
        ? { ...baseData, _customTemplate: customTemplateConfig }
        : baseData;

    const payload = {
      user_id: user.id,
      title: (overrideTitle ?? resumeTitle) || 'Untitled CV',
      template: chosenTpl,
      cv_data: dataToStore,
      ats_score: latestAtsResult?.overall_score ?? null,
      ats_feedback: latestAtsResult ?? null,
      is_primary: true,
    };

    if (activeResumeId) {
      const { data, error } = await supabase
        .from('resumes')
        .update(payload)
        .eq('id', activeResumeId)
        .eq('user_id', user.id)
        .select()
        .single();
      if (error) throw error;
      setResumes((prev) => prev.map((r) => (r.id === data.id ? data : r)));
      return data;
    } else {
      const { data, error } = await supabase.from('resumes').insert(payload).select().single();
      if (error) throw error;
      setActiveResumeId(data.id);
      setResumes((prev) => [data, ...prev]);
      return data;
    }
  };

  const duplicateResumeInCloud = async () => {
    if (!user) throw new Error('You must be signed in to duplicate your CV.');
    const copyTitle = `${resumeTitle || 'My CV'} (Copy)`;
    const { data, error } = await supabase
      .from('resumes')
      .insert({
        user_id: user.id,
        title: copyTitle,
        template: selectedTemplate,
        cv_data: cvData,
        is_primary: false,
      })
      .select()
      .single();
    if (error) throw error;
    setResumes((prev) => [data, ...prev]);
    setActiveResumeId(data.id);
    setResumeTitle(data.title);
    return data;
  };

  const createNewBlankResume = () => {
    setActiveResumeId(null);
    setResumeTitle('New CV Draft');
    setSelectedTemplate('editorial-emerald-brush');
    setCustomTemplateConfig(null);
    setCvData(createEmptyCV(user?.email || '', user?.user_metadata?.full_name || ''));
  };

  const selectResume = (resumeRow) => {
    if (!resumeRow) return;
    setActiveResumeId(resumeRow.id);
    setResumeTitle(resumeRow.title || 'Untitled CV');
    setSelectedTemplate(resumeRow.template || 'classic');
    if (resumeRow.cv_data?._customTemplate) {
      setCustomTemplateConfig(resumeRow.cv_data._customTemplate);
    }
    setCvData(resumeRow.cv_data || createEmptyCV());
    if (resumeRow.ats_feedback) {
      setLatestAtsResult(resumeRow.ats_feedback);
    }
  };

  const deleteResume = async (id) => {
    if (!user) return;
    const { error } = await supabase.from('resumes').delete().eq('id', id).eq('user_id', user.id);
    if (error) throw error;
    const remaining = resumes.filter((r) => r.id !== id);
    setResumes(remaining);
    if (activeResumeId === id) {
      if (remaining.length > 0) {
        selectResume(remaining[0]);
      } else {
        createNewBlankResume();
      }
    }
  };

  const saveAtsToActiveResume = async (analysis) => {
    setLatestAtsResult(analysis);
    if (!user || !activeResumeId) return;
    await supabase
      .from('resumes')
      .update({
        ats_score: analysis.overall_score,
        ats_feedback: analysis,
      })
      .eq('id', activeResumeId)
      .eq('user_id', user.id);
    setResumes((prev) =>
      prev.map((r) =>
        r.id === activeResumeId ? { ...r, ats_score: analysis.overall_score, ats_feedback: analysis } : r
      )
    );
  };

  const saveRoadmapToCloud = async (roadmapObj, jobDescription = '') => {
    if (!user) throw new Error('Sign in to save roadmaps.');
    const { data, error } = await supabase
      .from('roadmaps')
      .insert({
        user_id: user.id,
        target_role: roadmapObj.target_role,
        job_description: jobDescription || null,
        skills_have: roadmapObj.skills_have || [],
        missing_skills: roadmapObj.missing_skills || [],
        weekly_plan: roadmapObj.weekly_plan || [],
      })
      .select()
      .single();
    if (error) throw error;
    setRoadmaps((prev) => [data, ...prev]);
    setActiveRoadmap(data);
    return data;
  };

  const deleteRoadmap = async (id) => {
    if (!user) return;
    const { error } = await supabase.from('roadmaps').delete().eq('id', id).eq('user_id', user.id);
    if (error) throw error;
    setRoadmaps((prev) => prev.filter((r) => r.id !== id));
    if (activeRoadmap?.id === id) {
      setActiveRoadmap(null);
    }
  };

  const getChatContextPayload = () => {
    const missingSkills = (activeRoadmap?.missing_skills || [])
      .map((m) => (typeof m === 'string' ? m : m?.skill))
      .filter(Boolean);
    const weaknesses = (latestAtsResult?.weaknesses || []).map((w) => w.title).filter(Boolean);

    return {
      cv_data: cvData,
      latest_ats_score: latestAtsResult?.overall_score ?? null,
      ats_weaknesses: weaknesses,
      missing_skills: missingSkills,
      target_role: targetRole || activeRoadmap?.target_role || cvData?.personalInfo?.jobTitle || null,
    };
  };

  return (
    <CareerContext.Provider
      value={{
        resumes,
        activeResumeId,
        resumeTitle,
        setResumeTitle,
        selectedTemplate,
        setSelectedTemplate,
        customTemplateConfig,
        setCustomTemplateConfig,
        cvData,
        setCvData,
        latestAtsResult,
        setLatestAtsResult,
        roadmaps,
        activeRoadmap,
        setActiveRoadmap,
        targetRole,
        setTargetRole,
        dbError,
        loadingWorkspace,
        loadWorkspaceData,
        saveResumeToCloud,
        duplicateResumeInCloud,
        createNewBlankResume,
        selectResume,
        deleteResume,
        saveAtsToActiveResume,
        saveRoadmapToCloud,
        deleteRoadmap,
        getChatContextPayload,
      }}
    >
      {children}
    </CareerContext.Provider>
  );
}

export function useCareer() {
  const ctx = useContext(CareerContext);
  if (!ctx) throw new Error('useCareer must be used inside CareerProvider');
  return ctx;
}
