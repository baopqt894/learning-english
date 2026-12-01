"use client";

import { createEnglishMicrophone, micMessages, type MicPhase } from '@/lib/english-microphone';
import { speakEnglish, stopClassroomVoice } from '@/lib/classroom-voice';
import { equipmentNames, nearbyEquipment,type EquipmentName } from '@/lib/campus-detail-layout';
import { adoptCompanion, companionGrowth } from '@/lib/campus-companion';
import { SongChallenge, CompanionPanel } from './campus-club';
import { equipmentRound } from '@/lib/equipment-lessons';
import { ComputerExam } from './computer-exam';
import { attemptItems, computerAttempt, computerExamRound, type ExamItem } from '@/lib/computer-exam';
import { ListeningLab } from './listening-lab';
import { song } from '@/lib/music-room-song';
import { listeningBank, listeningRound, restoreListeningDraft, roundScore, type ListeningDraft, type LabRecord, type ListeningLine } from '@/lib/listening-lab';
import { nearbyListeningStation, nearbyExamStation } from '@/lib/learning-room-layout';
import { nearbyPark } from '@/lib/recreation-park';
import { WORKSHOPS, nearbyWorkshop } from '@/lib/workshop-wing';
import { LanguageSelect, Phrasebook, StudentContext, useStudent } from './student-support';
import { dialogueMeaning, rememberPhrase, translate, type Phrase, type StudentSettings } from '@/lib/student-support';
import { conversationClue } from '@/lib/conversation-support';
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  collectReward,
  LESSONS,
  conversationDestination,
  conversationPrompt,
  earnedXP,
  encounterHistory,
  evaluateTurn,
  freshProgress,
  nextGoal,
  PLACES,
  QUESTS,
  SCHOOL,
  type Place,
  type Progress,
} from "@/lib/game";
import {MissionGuide} from './mission-guide';
import {CampaignJournal,CampaignTracker} from './campaign-journal';
import {acceptStory,hasAcceptedStory,hasStoryProof,STORY_CHAPTERS,freshCampaign,storyChapterIndex,answerStory,hintStory,retryStory,finishStory,recordStoryEvent,type StoryLocation,type StoryChapter} from '@/lib/campaign';
import {nearStoryLocation,storyPosition} from '@/lib/campaign-locations';
import { campusPositionTracker } from '@/lib/position-checkpoint';
import { useProgress } from "@/lib/progress-store";
import type { AccountSession } from "@/lib/account";
import type { WorldHandle } from "./campus-world";
import { CampusPhotoMode } from "./campus-photo-mode";
import {PlacePractice} from "./place-practice";
import { nearReadingTable } from '@/lib/reading-pavilion';
import { pavilionReadingRound } from '@/lib/pavilion-reading';
import { levelMissionRound, placePracticeRound, practiceQuestionKey, type PlaceQuestion } from '@/lib/place-practice';
import { LEVEL_MISSIONS, LEVEL_MISSION_IDS, englishTier, TIER_LEVEL, type EnglishTier, type LevelMissionId } from '@/lib/cadet-tiers';
import { createQuizHistory } from '@/lib/browser-quiz-history';
import {PETS,hasStationPass,STATION_PASS_DURATION,petArea,petForStation,petStatus,feedPet,type PetId} from "@/lib/pet-care";
import {CompetitionArena,type CompetitionView} from "./competition-arena";
import { SportsJournal } from './sports-journal';
import { FriendsButton, FriendsPanel, sendFriendsAction } from './friends-panel';
import type { InvitedRace } from '@/lib/friends';
import { COMPETITIONS, type RaceRegistrationSelection } from '@/lib/competition-catalog';
import { cadetLevel, completeChallenge } from '@/lib/challenge-xp';
import { CHARACTER_PROFILES } from '@/lib/campus-character-profiles';
import { CAMPUS_RESIDENTS, residentMeetingPoint } from '@/lib/campus-residents';
import { RESIDENT_MISSIONS, matchResidentProof, startResidentMission, type ResidentKind, type ResidentProof } from '@/lib/resident-missions';
import { drawQuestions, shuffled } from '@/lib/question-rotation';
import type { DistrictStationId } from '@/lib/campus-districts-layout';
import { campusDay, classroomDaily, passedClassroomQuiz, currentDaily, dailyMissions, recordDaily, type DailyEvent } from '@/lib/daily-missions';
import { SPORTS_VENUES, nearbySportsVenue, type SportsVenueId } from '@/lib/sports-layout';

import { FieldworkHud } from "./fieldwork-hud";
import { canResumeWork, prepareWork, freshFieldwork, nextWorkTask, replayFieldwork, reportWork, type WorkKind, type Tool, type WorkFrame } from "@/lib/fieldwork";
import { CampusActivities } from './campus-activities';
import { ACTIVITIES, ACTIVITY_IDS, activityUnlocked, finishActivity, type ActivityId } from '@/lib/activities';
import { Icon } from "./icon";
import { NpcPortrait } from "./npc-portrait";
import type { CampusPeer } from '@/lib/campus-presence';
import { CampusMinimap } from "./campus-minimap";
import { CampusLeaderboards } from "./campus-leaderboards";
import { CampusMap, type AtlasDestination } from "./campus-map";
import { campusAreaName, EXPLORATION_ZONES, type CampusPosition, type MapPoint, type ZoneId } from "@/lib/campus-map";

const World = dynamic(
  () => import("./campus-world").then((module) => module.CampusWorld),
  {
    ssr: false,
    loading: () => (
      <div className="world-loading">
        <span className="loading-ring" />
        Đang mở cổng trường…
      </div>
    ),
  },
);
type Tab = "explore" | "journey" | "teacher" | "menu" | "phrasebook";

function Cadet({
  variant = 0,
  small = false,
}: {
  variant?: number;
  small?: boolean;
}) {
  return (
    <span
      className={`cadet-portrait avatar-${variant}${small ? " avatar-small" : ""}`}
      aria-hidden="true"
    />
  );
}

type PracticeRequest = {area:string; reading?:true;feeding?:PetId;work?:WorkKind;station?:'rescue-ring';mission?:LevelMissionId;resident?:ResidentKind};

const SYNC_LABELS = {
  saved: 'Tiến độ đã lưu vào tài khoản.',
  saving: 'Đang lưu tiến độ…',
  offline: 'Máy chủ chưa nhận được tiến độ mới. Hãy thử lưu lại.',
  conflict: 'Tiến độ đã được cập nhật trên thiết bị khác.',
};

export function CampusGame({ account, onExpired, onLogout }: {
  account: AccountSession;
  onExpired: () => void;
  onLogout: () => Promise<void>;
}) {
  const { progress, saveProgress, saveAvailable, sync, flush, resolveConflict } = useProgress(account, onExpired);
  const {settings: deviceSettings, change: changeDevice} = useStudent();
  const settings = progress.student ?? deviceSettings;
  const t = useCallback((text: string) => translate(settings.language, text), [settings.language]);
  const studentContext = useMemo(() => {
    function change(value: StudentSettings) {
      if (value.language !== deviceSettings.language) changeDevice({...deviceSettings, language:value.language});
      saveProgress({...progress, student:value});
    }
    function remember(phrase: Phrase) {
      const phrases = rememberPhrase(settings.phrases, phrase);
      if (phrases !== settings.phrases) change({...settings, phrases});
    }
    return {settings, change, remember};
  }, [settings, deviceSettings, changeDevice, progress, saveProgress]);
  const {remember} = studentContext;
  useEffect(() => {
    document.documentElement.lang = settings.language;
    window.speechSynthesis?.getVoices();
  }, [settings.language]);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [tab, setTab] = useState<Tab>("explore");
  const [near, setNear] = useState<Place | null>(null);
  const [talking, setTalking] = useState<Place | null>(null);
  const [draft, setDraft] = useState("");
  const [retryCount,setRetryCount] = useState(0);
  const [reviewOpen,setReviewOpen] = useState(false);
  const [storyOpen,setStoryOpen]=useState<boolean|'list'>(false);
  const storyOfferDestination=useRef<{location:StoryLocation; started:boolean}|null>(null);
  const [positionTracker] = useState(() => campusPositionTracker(account));
  const { initialPosition } = positionTracker;
  const [nearbyPeers,setNearbyPeers] = useState<CampusPeer[]>([]);
  const [playerPosition,setPlayerPosition]=useState({...(initialPosition ?? {x:0,z:6,heading:0}),route:[] as MapPoint[]});
  const [returnToStory,setReturnToStory]=useState(false);
  const campaign=progress.campaign||freshCampaign();
  const storyIndex=storyChapterIndex(campaign);
  const storyChapter=STORY_CHAPTERS[storyIndex];
  const storyNearby=!!storyChapter&&nearStoryLocation(storyChapter.location,playerPosition);
  const [activityOpen,setActivityOpen] = useState(false);
  const [swimOpen,setSwimOpen]=useState(false);
  const [competitionView,setCompetitionView]=useState<CompetitionView|null>(null);
  const [placePractice,setPlacePractice]=useState<(PracticeRequest & {tier:EnglishTier;questions:PlaceQuestion[]})|null>(null);
  const [lab,setLab] = useState<{station:string;items:ListeningLine[];draft?:ListeningDraft}|null>(null);
  const [songOpen,setSongOpen]=useState(false);
  const [companionOpen,setCompanionOpen]=useState(false);
  const [equipmentSetting,setEquipmentSetting]=useState('');
  const [exam,setExam] = useState<{station:string;equipment?:EquipmentName;tier:EnglishTier;items:ExamItem[];initialAnswers?:string[]}|null>(null);
  const [levelMissionTravel, setLevelMissionTravel] = useState<LevelMissionId | null>(null);
  const [quizHistory] = useState(() => createQuizHistory(account.id));
  const stationPass = progress.stationPass ?? null;
  const [competitionVenue,setCompetitionVenue]=useState<SportsVenueId>('pool');
  const [registrationSelection, setRegistrationSelection] = useState<RaceRegistrationSelection | null>(null);
  const [sportsJournal,setSportsJournal]=useState<'venues'|'daily'|null>(null);
  const [mobileHudOpen, setMobileHudOpen] = useState(false);
  const mobileHudTrigger = useRef<HTMLButtonElement>(null);
  const [friendsOpen,setFriendsOpen]=useState(false);
  const [invitedRace,setInvitedRace]=useState<InvitedRace|null>(null);
  const [day,setDay]=useState(0);
  const registration=nearbySportsVenue(playerPosition.x,playerPosition.z);
  const deskTrigger=useRef<HTMLButtonElement>(null);
  const closeSwim=useCallback(()=>{
    setSwimOpen(false);setCompetitionView(null);setRegistrationSelection(null);
    requestAnimationFrame(()=>deskTrigger.current?.focus());
  },[]);
  useEffect(()=>{
    const updateDay=()=>setDay(campusDay(Date.now()));
    const frame=requestAnimationFrame(updateDay);
    const timer=setInterval(updateDay,10_000);
    return ()=>{cancelAnimationFrame(frame);clearInterval(timer);};
  },[]);
  const [physicalWork,setPhysicalWork] = useState<WorkKind|null>(null);
  const [workTool,setWorkTool] = useState<Tool>('hands');
  const [studyTravel,setStudyTravel] = useState(false);
  const [classStudy,setClassStudy] = useState(false);
  const [atClassroom,setAtClassroom] = useState(false);
  const firstWorkStop = useRef<string | null>(null);
  const [workFrame,setWorkFrame] = useState<WorkFrame>({near:false,busy:false,percent:0,message:''});
  const updateWorkFrame=useCallback((f:WorkFrame)=>setWorkFrame(old=>old.near===f.near&&old.busy===f.busy&&old.percent===f.percent&&old.message===f.message&&old.mapMode===f.mapMode?old:f),[]);
  const [activityInitial,setActivityInitial] = useState<ActivityId|undefined>();
  const [reviewChoice,setReviewChoice] = useState<number | null>(null);
  const [turnFeedback,setTurnFeedback] = useState<"success" | "retry" | null>(null);
  const [openingLine, setOpeningLine] = useState("");
  const [conversationTurns, setConversationTurns] = useState(0);
  const [practiceFirst,setPracticeFirst] = useState(false);
  const [hint, setHint] = useState(false);
  const [responseMode, setResponseMode] = useState<"text" | "voice" | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [help, setHelp] = useState(false);
  const [capture] = useState(createEnglishMicrophone);
  const [micPhase, setMicPhase] = useState<MicPhase>('idle');
  const listening = micPhase !== 'idle';
  const [notice, setNotice] = useState("");
  const saveReward = useCallback((updated: Progress) => {
    if (updated === progress) return;
    saveProgress(updated);
    const before = earnedXP(progress), after = earnedXP(updated);
    if (after <= before) return;
    const level = cadetLevel(after).level;
    const beforeLevel = cadetLevel(before).level;
    const newMission = LEVEL_MISSION_IDS.some(id => LEVEL_MISSIONS[id].level > beforeLevel && LEVEL_MISSIONS[id].level <= level);
    const unlock = englishTier(level) !== englishTier(beforeLevel) ? ` · ${englishTier(level)} unlocked`
      : newMission ? ' · New level mission unlocked' : '';
    setNotice(level > beforeLevel ? `Level ${level} reached${unlock} · +${after - before} XP` : `Mission complete · +${after - before} XP`);
  }, [progress, saveProgress]);
  const completeDaily = useCallback((event:DailyEvent, at=Date.now(), challenge?:string, base:Progress=progress)=>{
    const today=campusDay(Date.now()), eventDay=campusDay(at);
    const daily = today === eventDay ? recordDaily(base.daily,eventDay,event) : base.daily;
    const challenges = challenge ? completeChallenge(base.challenges, challenge) : base.challenges;
    if (base === progress && daily === base.daily && challenges === base.challenges) return;
    setDay(today);
    saveReward({...base,daily,challenges});
  },[progress,saveReward]);
  const [autoVoiceMuted, setAutoVoiceMuted] = useState(false);
  const [speaking, setSpeaking] = useState<Place | null>(null);
  const [reward, setReward] = useState<number | null>(null);
  const [retryReset, setRetryReset] = useState(false);
  const [mapVisible, setMapVisible] = useState(true);
  const [artGallery, setArtGallery] = useState(false);
  const [highQuality, setHighQuality] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [rankingsOpen, setRankingsOpen] = useState(false);
  const [atlasDestination, setAtlasDestination] = useState<AtlasDestination | null>(null);
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [areaName, setAreaName] = useState(() => campusAreaName(playerPosition));
  const worldRef = useRef<WorldHandle>(null);
  const [has3D,setHas3D] = useState(false);
  const [navigationReady, setNavigationReady] = useState(false);
  const navigation = useRef<WorldHandle | null>(null);
  const pendingWalk = useRef<((world: WorldHandle) => void) | null>(null);
  const runWhenReady = useCallback((walk: (world: WorldHandle) => void) => {
    const world = navigation.current;
    if (!world) { pendingWalk.current = walk; return; }
    pendingWalk.current = null;
    walk(world);
  }, []);
  const walkToPractice = (station: DistrictStationId) =>
    requestAnimationFrame(() => runWhenReady(world => world.goToPractice(station)));
  const walkToMission = useCallback((location: StoryLocation) => runWhenReady(world => {
    if (Object.hasOwn(PLACES,location)) world.goTo(location as Place);
    else world.goToZone(location as ZoneId);
  }), [runWhenReady]);
  const onNavigationReady = useCallback((world: WorldHandle | null, has3D=false) => {
    setHas3D(has3D);
    navigation.current = world;
    setNavigationReady(!!world);
    if (world && pendingWalk.current) runWhenReady(pendingWalk.current);
  }, [runWhenReady]);
  useEffect(() => {
    const saveLocation = () => {
      positionTracker.observe(worldRef.current?.currentPosition());
      void positionTracker.flush();
    };
    const visibility = () => { if (document.hidden) saveLocation(); };
    const timer = window.setInterval(positionTracker.tick, 1000);
    window.addEventListener('pagehide', saveLocation);
    window.addEventListener('online', saveLocation);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pagehide', saveLocation);
      window.removeEventListener('online', saveLocation);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [positionTracker]);
  const photoTrigger = useRef<HTMLButtonElement>(null);
  const autoSpokenPlace = useRef<Place | null>(null);
  const stopSpeech = useCallback(() => {
    stopClassroomVoice();
    setSpeaking(null);
  }, []);
  const messagesRef = useRef<HTMLDivElement>(null);
  const draftRef = useRef<HTMLInputElement>(null);
  const quest = QUESTS[progress.active];
  const lesson = LESSONS[progress.active];
  const goal = nextGoal(progress);
  const xp = earnedXP(progress);
  const level = cadetLevel(xp);
  const tier = englishTier(level.level);
  const travelingMission = levelMissionTravel ? LEVEL_MISSIONS[levelMissionTravel] : null;
  const finished = quest.goals.every((g) => progress.goals.includes(g.id));
  const allDone = progress.completed.length === QUESTS.length;
  const destination = conversationDestination(progress);
  const storyTurnIn = finished && !!destination && near === destination;
  const storyAction = storyTurnIn ? "Turn in mission" : near && goal?.place === near && !allDone
    ? (progress.goals.length ? "Continue mission" : "Start mission") : "Talk";
  const currentPlace = talking || near || goal?.place || "courtyard";
  const person = PLACES[currentPlace];
  const dialogueName = t(person.npc);
  const dialogueRole = currentPlace === "courtyard" ? "Student guide" : currentPlace === "library" ? "School librarian" : "Canteen staff";
  const encounterGoal = goal?.place === talking ? goal : undefined;

  useEffect(() => {
    return () => {
      capture.cancel();
      stopSpeech();
    };
  }, [capture, stopSpeech]);
  useEffect(() => {
    messagesRef.current?.scrollTo({
      top: messagesRef.current.scrollHeight,
      behavior: "instant",
    });
  }, [conversationTurns, talking, showHistory]);
  useEffect(() => {
    const sync = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const closePhoto = useCallback(() => {
    worldRef.current?.endPhoto();
    setPhotoOpen(false);
    requestAnimationFrame(() => photoTrigger.current?.focus());
  }, []);
  const openPhoto = () => {
    if (worldRef.current?.beginPhoto()) {
      setNotice("");
      setPhotoOpen(true);
    } else {
      setNotice("Máy ảnh cần cảnh 3D. Chờ cảnh tải xong rồi thử lại.");
    }
  };
  const openActivities = (id?:ActivityId) => {
    capture.cancel(); stopSpeech(); setTalking(null); setTab('explore');
    setActivityInitial(id); setActivityOpen(true);
  };
  const closeActivities = () => { stopClassroomVoice(); setActivityOpen(false); setClassStudy(false); };
  const leaveWork = useCallback(() => {
    firstWorkStop.current = null;
    worldRef.current?.holdWork(false);
    worldRef.current?.viewWork(false);
    setPhysicalWork(null);
    stopClassroomVoice();
    if (returnToStory) {
      setReturnToStory(false);
      setStoryOpen(true);
    }
  }, [returnToStory]);
  const beginFieldwork=(kind:WorkKind)=>{
    if(navigation.current && !navigation.current.fieldworkAvailable()){closeActivities();if(returnToStory){setReturnToStory(false);setStoryOpen(true);}setNotice('The campus is still loading. Try the assignment again in a moment.');return;}
    pendingWalk.current = null;
    worldRef.current?.viewWork(false);
    closeActivities();stopSpeech();setTalking(null);setTab('explore');setPhysicalWork(kind);setStudyTravel(false);setWorkTool('hands');
    setWorkFrame({near:false,busy:false,percent:0,message:''});
    const task=nextWorkTask(progress.fieldwork||freshFieldwork(),kind);
    firstWorkStop.current = task?.station ?? kind + '-board';
  };
  useEffect(() => {
    if (!physicalWork || !navigationReady || !navigation.current || !firstWorkStop.current) return;
    navigation.current.goToWork(firstWorkStop.current);
    firstWorkStop.current = null;
  }, [physicalWork, navigationReady]);

  function acceptResidentMission(id: ResidentKind) {
    if (progress.challenges?.includes(`resident/${id}`)) return;
    const task = RESIDENT_MISSIONS[id].task;
    const alreadyReported = task.type === 'work' && !!progress.fieldwork?.[task.work].reported;
    const residentMissions = startResidentMission(progress.residentMissions, id, alreadyReported);
    if (residentMissions !== progress.residentMissions) saveProgress({ ...progress, residentMissions });
  }

  function launchResidentMission(id: ResidentKind) {
    if (progress.residentMissions?.[id] !== 'active') return;
    const mission = RESIDENT_MISSIONS[id], task = mission.task;
    setMobileHudOpen(false);
    setLevelMissionTravel(null);
    setStudyTravel(false);
    switch (task.type) {
      case 'work':
        prepareFieldwork(task.work);
        break;
      case 'station':
        walkToPractice(task.station);
        setNotice(mission.summary);
        break;
      case 'visit':
        goToZone(task.zone);
        setNotice(mission.summary);
        break;
      case 'quiz': {
        const key = 'resident/'+id;
        const round = drawQuestions(task.questions, 2, q=>q.prompt, quizHistory.previous(key));
        quizHistory.record(key, round.map(q=>q.prompt));
        setPlacePractice({ area: 'courtyard', resident: id, tier: 'A1',
          questions: round.map(question => ({ ...question, options: shuffled(question.options) })) });
        break;
      }
    }
  }

  const reportResident = CAMPUS_RESIDENTS.find(r=>progress.residentMissions?.[r.kind]==='ready');
  function walkToResident(id:ResidentKind) {
    const resident=CAMPUS_RESIDENTS.find(r=>r.kind===id);
    if (!resident) return;
    setAtlasOpen(false);setMobileHudOpen(false);setStudyTravel(false);setLevelMissionTravel(null);
    setAtlasDestination({...residentMeetingPoint(resident),name:CHARACTER_PROFILES[id].name});
    requestAnimationFrame(() => runWhenReady(world => world.goToResident(id)));
  }

  function claimResidentMission(id: ResidentKind) {
    if (progress.residentMissions?.[id] !== 'ready') return;
    const residentMissions = { ...progress.residentMissions };
    delete residentMissions[id];
    saveReward({ ...progress, residentMissions, challenges: completeChallenge(progress.challenges, `resident/${id}`) });
  }

  const recordResidentTask = useCallback((base: Progress, proof: ResidentProof) => {
    const id = matchResidentProof(base.residentMissions, proof);
    const updated = id ? { ...base, residentMissions: { ...base.residentMissions, [id]: 'ready' as const } } : base;
    saveReward(updated);
    if (id) setNotice("");
  }, [saveReward]);

  function openListeningLab() {
    const position=worldRef.current?.currentPosition() ?? playerPosition;
    const station=nearbyListeningStation(position);
    if (!station || lab) return;
    const draft=restoreListeningDraft(progress.listeningDraft);
    if (draft) {
      const items=draft.ids.map(id=>listeningBank.find(q=>q.id===id)!);
      setLab({station:station.id,items,draft});
      return;
    }
    const key='listening-lab/'+tier;
    const last=progress.listeningLab?.[tier]?.replies.map(reply=>reply.id) ?? [];
    const items=listeningRound(tier,[...quizHistory.previous(key),...last]);
    quizHistory.record(key,items.map(q=>q.id));
    setLab({station:station.id,items});
  }
  function finishListeningLab(record:LabRecord) {
    saveReward({...progress,listeningDraft:undefined,listeningLab:{...progress.listeningLab,[record.tier]:record},
      daily:classroomDaily(progress.daily,campusDay(Date.now()),roundScore(record.replies),100)});
  }
  function openComputerExam() {
    const position = worldRef.current?.currentPosition() ?? playerPosition;
    const station = nearbyExamStation(position);
    if (!station || exam) return;
    const attempt = progress.computerAttempt;
    const items = attempt && attemptItems(attempt);
    if (attempt && items) {
      setExam({station:station.id,tier:attempt.tier,items,initialAnswers:attempt.answers});
    } else startComputerExam(station.id);
  }
  function startComputerExam(station:string) {
    const key = 'computer-exam/' + tier;
    const last = progress.computerAttempt;
    const previous = last?.tier === tier ? last.questions.map(q=>q.prompt) : [];
    const items = computerExamRound(tier, [...quizHistory.previous(key), ...previous]);
    quizHistory.record(key, items.map(q=>q.prompt));
    setExam({station,tier,items});
    saveProgress({...progress,computerAttempt:computerAttempt(tier,items,[])});
  }
  function openEquipment() {
    const position=worldRef.current?.currentPosition() ?? playerPosition;
    const station=nearbyEquipment(position);
    if (!station || exam) return;
    const key='equipment/'+station.name;
    const items=equipmentRound(station.name,quizHistory.previous(key));
    quizHistory.record(key,[...new Set(items.map(q=>q.instruction))]);
    setEquipmentSetting('');
    setExam({station:station.name,equipment:station.name,tier,items});
  }
  function finishComputerExam(correct:number, answers:string[]) {
    if (!exam) return;
    if (exam.equipment) {
      const name=exam.equipment;
      const best=Math.max(progress.equipmentScores?.[name]?.best??0,correct);
      saveReward({...progress,equipmentScores:{...progress.equipmentScores,[name]:{last:correct,best}},
        daily:classroomDaily(progress.daily,campusDay(Date.now()),correct,exam.items.length)});
      return;
    }
    const best = Math.max(progress.computerExams?.[exam.tier]?.best ?? 0, correct);
    saveReward({...progress, computerAttempt:computerAttempt(exam.tier,exam.items,answers), computerExams:{...progress.computerExams,[exam.tier]:{last:correct,best}},
      daily:classroomDaily(progress.daily,campusDay(Date.now()),correct,exam.items.length)});
  }
  function openPlacePractice(request: PracticeRequest) {
    const mission = request.mission ? LEVEL_MISSIONS[request.mission] : null;
    if (mission && (level.level < mission.level || !nearStoryLocation(mission.area, playerPosition))) return;
    const quizTier = mission?.tier ?? tier;
    const key = request.mission ? `mission/${request.mission}` : `practice/${request.reading ? "reading-table" : request.feeding ?? request.area}/${quizTier}`;
    const previous = quizHistory.previous(key);
    const questions = request.reading ? pavilionReadingRound(quizTier, previous) : request.mission
      ? levelMissionRound(request.mission, previous) : placePracticeRound(request.area, quizTier, previous, request.feeding);
    quizHistory.record(key, questions.map(practiceQuestionKey));
    setPlacePractice({ ...request, tier: quizTier, questions });
  }
  const prepareFieldwork = (kind: WorkKind) => {
    if (canResumeWork(progress.fieldwork, kind)) { beginFieldwork(kind); return; }
    closeActivities();
    openPlacePractice({ area: kind === 'garden' ? 'vegetable-garden' : 'dormitory', work: kind });
  };
  const closePlacePractice = useCallback(() => {
    setPlacePractice(null);
    if (placePractice?.work && returnToStory) {
      setReturnToStory(false);
      setStoryOpen(true);
    }
  }, [placePractice?.work,returnToStory]);
  function completePlacePractice(completedAt: number) {
    if (!placePractice) return;
    const { area, feeding, work, station, mission, resident } = placePractice;
    if (resident) {
      const daily = recordDaily(progress.daily, campusDay(completedAt), { type: 'quiz' });
      recordResidentTask({ ...progress, daily }, { type: 'quiz', resident });
      setPlacePractice(null);
      return;
    }
    if (mission && level.level < LEVEL_MISSIONS[mission].level) { setPlacePractice(null); return; }
    const achievement = mission ? `mission/${mission}` : feeding || station ? undefined : `quiz/${area}`;
    const cooldown = feeding ? petStatus(progress.pets ?? {}, feeding).nextMealIn : 0;
    const destination = station ?? (feeding && !cooldown ? PETS[feeding].station : undefined);
    let updated = progress;
    if (work) updated = { ...updated, fieldwork: prepareWork(progress.fieldwork ?? freshFieldwork(), work) };
    if (destination) updated = { ...updated, stationPass: {station: destination, expiresAt: completedAt + STATION_PASS_DURATION} };
    completeDaily({type:'quiz'}, completedAt, achievement, updated);
    setPlacePractice(null);
    if (work) { beginFieldwork(work); return; }
    if (cooldown) { setNotice(`Next meal available in ${Math.ceil(cooldown / 1000)} seconds.`); return; }
    if (!destination) return;
    walkToPractice(destination);
    setNotice(station ? 'Safety quiz passed. Hold the throw button to use the life ring.' : 'Food earned. Hold the feeding button at the marked station.');
  }
  function openStationQuiz(id: DistrictStationId) {
    if (id === 'rescue-ring') { openPlacePractice({area:'swimming',station:id}); return; }
    const pet = petForStation(id);
    if (!pet) return;
    if (petStatus(progress.pets??{},pet).nextMealIn > 0) { openPlacePractice({area:petArea(pet)}); return; }
    openPlacePractice({area:petArea(pet),feeding:pet});
  }
  function completeStation(id: DistrictStationId, difficulty: EnglishTier = 'A1') {
    const pet = petForStation(id);
    let pets = progress.pets;
    if (pet) {
      const care = pets ?? {};
      pets = feedPet(care, pet);
      if (pets === care) return;
    }
    const usesPass = !!pet || id === 'rescue-ring';
    if (usesPass && !hasStationPass(stationPass, id)) return;
    const next = recordStoryEvent(campaign,id);
    if (id === 'balance' && level.level < TIER_LEVEL[difficulty]) return;
    const challenge = id === 'balance' && difficulty !== 'A1' ? `station/${id}/${difficulty}` : `station/${id}`;
    const challenges = completeChallenge(progress.challenges, challenge);
    const daily = id === 'balance' ? recordDaily(progress.daily,campusDay(Date.now()),{type:'quiz'}) : progress.daily;
    const updated = usesPass || next !== campaign || pets !== progress.pets || challenges !== progress.challenges || daily !== progress.daily
      ? { ...progress, stationPass: usesPass ? undefined : progress.stationPass, campaign: next, pets, challenges, daily } : progress;
    recordResidentTask(updated, { type: 'station', station: id });
  }
  useEffect(() => {
    if (!physicalWork) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') leaveWork(); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [physicalWork, leaveWork]);

  const modalOpen =
    tab !== "explore" ||
    help ||
    reward !== null ||
    retryReset ||
    artGallery ||
    songOpen || companionOpen || rankingsOpen || atlasOpen || reviewOpen || photoOpen || activityOpen || !!storyOpen || !!lab || !!exam || !!placePractice || !!sportsJournal || friendsOpen;
  useEffect(() => {
    if (!notice || talking || modalOpen || swimOpen) return;
    const timer = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timer);
  }, [notice, talking, modalOpen, swimOpen]);

  useEffect(() => {
    if (!modalOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const mobileHudButton = mobileHudTrigger.current;
    const getDialog = () => {
      const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]');
      return dialogs[dialogs.length - 1];
    };
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const getFocusable = () => {
      const dialog = getDialog();
      return dialog
        ? Array.from(
            dialog.querySelectorAll<HTMLElement>(
              'button:not(:disabled),a[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,[tabindex="0"]',
            ),
          ).filter((item) => !item.closest("[inert]") && item.getClientRects().length > 0)
        : [];
    };
    const frame = requestAnimationFrame(() => {
      const focusable = getFocusable();
      if (!focusable.some((item) => item === document.activeElement))
        focusable[0]?.focus();
    });
    const trap = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if(songOpen)setSongOpen(false);
        else if(companionOpen)setCompanionOpen(false);
        else if(rankingsOpen){setRankingsOpen(false);}
        else if(friendsOpen){setFriendsOpen(false);}
        else if(sportsJournal){setSportsJournal(null);}
        else if(lab){setLab(null);}
        else if(exam){setExam(null);}
        else if(placePractice){closePlacePractice();}
        else if (storyOpen) {setStoryOpen(false);stopClassroomVoice();}
        else if (activityOpen) { stopClassroomVoice(); setActivityOpen(false); setClassStudy(false); }
        else if (photoOpen) closePhoto();
        else if (reviewOpen) setReviewOpen(false);
        else if (atlasOpen) setAtlasOpen(false);
        else if (artGallery) setArtGallery(false);
        else if (help) setHelp(false);
        else if (retryReset) setRetryReset(false);
        else if (reward !== null) setReward(null);
        else if (tab !== "explore") setTab("explore");
      }
      if (event.key !== "Tab") return;
      const items = getFocusable();
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", trap);
      if (previousFocus?.getClientRects().length) previousFocus.focus();
      else mobileHudButton?.focus();
    };
  }, [modalOpen, tab, help, retryReset, reward, artGallery, atlasOpen, reviewOpen, photoOpen, closePhoto, activityOpen, storyOpen,lab,exam,placePractice,closePlacePractice,sportsJournal,friendsOpen,rankingsOpen,songOpen,companionOpen]);

  const updateMapPlayer = useCallback((x: number, z: number, heading: number, route: readonly MapPoint[], stand?: CampusPosition) => {
    positionTracker.observe(stand ?? {x,z,heading});
    const classroom=EXPLORATION_ZONES.find(z=>z.id==='classrooms')!;setAtClassroom(Math.hypot(x-classroom.x,z-classroom.z)<.85);
    const destination = storyOfferDestination.current;
    if (destination) {
      const target = storyPosition(destination.location);
      if (route.length) destination.started = true;
      else if (Math.hypot(x-target.x,z-target.z) < 1.5 && nearStoryLocation(destination.location,{x,z})) {
        storyOfferDestination.current = null;
        if (!modalOpen && !talking && !swimOpen && !physicalWork && tab === 'explore') setStoryOpen(true);
      } else if (destination.started) storyOfferDestination.current = null;
    }
    const waypoints = [...route]; // The world consumes its route in place.
    setPlayerPosition(old => old.x === x && old.z === z && old.heading === heading &&
      old.route.length === waypoints.length && old.route[0] === waypoints[0] && old.route.at(-1) === waypoints.at(-1)
      ? old : {x, z, heading, route: waypoints});
    if (progress.residentMissions?.nam === 'active' && Math.hypot(x - classroom.x, z - classroom.z) < .85) {
      recordResidentTask(progress, { type: 'visit', zone: 'classrooms' });
    }
  }, [positionTracker, progress, recordResidentTask, modalOpen, talking, swimOpen, physicalWork, tab]);
  const walkToRegistration = (venue:SportsVenueId, selection:RaceRegistrationSelection | null = null) => {
    setRegistrationSelection(selection);
    setSportsJournal(null);
    setMobileHudOpen(false);
    setAtlasOpen(false);
    const destination=SPORTS_VENUES[venue];
    setAtlasDestination({...destination.approach,name:destination.name});
    setNotice(t(destination.name)+' · '+t('Register when you reach the desk.'));
    requestAnimationFrame(()=>runWhenReady(world => world.goToRegistration(venue)));
  };
  const room = nearbyWorkshop(playerPosition);
  const tool = nearbyEquipment(playerPosition);
  const headset = nearbyListeningStation(playerPosition);
  const examStation = nearbyExamStation(playerPosition);
  const park = nearbyPark(playerPosition);
  const currentWorkshop = room ?? (park && {kind:park.id,title:park.title});
  const goToZone = (zoneId: ZoneId) => {
    const sport = zoneId==='swimming'?'pool':zoneId==='athletics'?'track':zoneId==='field-games'?'field':null;
    if(sport){walkToRegistration(sport);return;}
    const zone = EXPLORATION_ZONES.find((z) => z.id === zoneId)!;
    setMobileHudOpen(false);
    setAtlasOpen(false);
    setTalking(null);
    setHint(false);
    capture.cancel();
    stopSpeech();
    requestAnimationFrame(()=>runWhenReady(world => world.goToZone(zoneId)));
    setNotice(
      zoneId === 'language' ? t('Walk to a headset, then listen and repeat.') : zoneId === 'computer' ? t("Walk to a computer, then use it to take an English test.") : WORKSHOPS.some(b => b.kind === zoneId) ? t("Follow the path inside and start the lesson.") : zoneId === "garden" ? t("Walk through the pavilion door, then read at the table.") : t('Walk to')+' '+t(zone.english)+(['livestock','training','fish-pond'].includes(zone.id)?' · '+t('Use the marked practice stations.'):''),
    );
  };

  function startLevelMission(id: LevelMissionId) {
    const mission = LEVEL_MISSIONS[id];
    if (level.level < mission.level) return;
    closeActivities();
    setMobileHudOpen(false);
    setStudyTravel(false);
    if (nearStoryLocation(mission.area, playerPosition)) {
      setLevelMissionTravel(null);
      openPlacePractice({area:mission.area,mission:id});
    } else {
      setLevelMissionTravel(id);
      const area = mission.area;
      if (area === 'courtyard' || area === 'library' || area === 'canteen') goTo(area);
      else goToZone(area);
      setNotice(`Head to ${mission.place} to start ${mission.title}.`);
    }
  }

  const travelStory=(location:StoryLocation)=>{
    storyOfferDestination.current=storyChapter?.location===location && !hasAcceptedStory(campaign,storyChapter) ? {location,started:false} : null;
    setMobileHudOpen(false);setStoryOpen(false);setAtlasOpen(false);setTalking(null);setTab('explore');stopSpeech();
    requestAnimationFrame(()=>walkToMission(location));
    setNotice(t("Walk to mission") + " · " + t(STORY_CHAPTERS.find(c=>c.location===location)?.place||location));
  };
  const openStory=()=>{storyOfferDestination.current=null;stopSpeech();setTalking(null);setTab('explore');setStoryOpen(true);};
  const openStoryList=()=>{storyOfferDestination.current=null;setMobileHudOpen(false);setStoryOpen('list');};
  const practicalStory=(chapter:StoryChapter)=>{
    setStoryOpen(false);
    if(chapter.proof==='garden'||chapter.proof==='duty'){setReturnToStory(true);prepareFieldwork(chapter.proof);}
    else if(chapter.proof!=='visit'){walkToPractice(chapter.proof);setNotice('Complete the marked action, then reopen your mission to write the report.');}
    else travelStory(chapter.location);
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setNotice(
        "Màn chơi đang phủ toàn khung trình duyệt. Có thể dùng F11 để ẩn thanh trình duyệt trên máy tính.",
      );
    }
  };

  const speak = useCallback((text: string, place: Place, automatic = false) => {
    if (automatic && autoVoiceMuted) return;
    setSpeaking(null);
    speakEnglish(text,settings,{
      start:()=>setSpeaking(place),
      end:()=>setSpeaking(null),
      error:()=>{setSpeaking(null);setNotice("Voice playback failed. You can still read the dialogue.");},
    });
  }, [autoVoiceMuted, settings]);

  const openConversation = useCallback(() => {
    if (!near) return;
    setTalking(near);
    setOpeningLine(conversationPrompt(progress, near));
    setConversationTurns(0);
    setTurnFeedback(null);
    setRetryCount(0);
    setPracticeFirst(false);
    setResponseMode(null);
    setShowHistory(false);
    setHint(false);
    setDraft("");
    setNotice("");

  }, [near, progress]);

  const navigate = (next: Tab) => {
    setTab(next);
    setTalking(null);
    setHint(false);
    setDraft("");
    capture.cancel();
    stopSpeech();
  };

  const goTo = (place: Place) => {
    setTab("explore");
    setMobileHudOpen(false);
    setAtlasOpen(false);
    setTalking(null);
    setHint(false);
    capture.cancel();
    stopSpeech();
    requestAnimationFrame(()=>walkToMission(place));
    setNotice(
      t("Walk to mission") + " · " + t(PLACES[place].english),
    );
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!talking || !draft.trim() || near !== talking || listening) return;
    const result = evaluateTurn(progress, talking, draft.trim());
    setPracticeFirst(false);
    setConversationTurns(turns => turns + 1);
    saveProgress(result.progress);
    setDraft("");
    if (result.support) {
      setTurnFeedback(null);
      setNotice("");
    } else {
      setTurnFeedback(result.achieved ? "success" : "retry");
      setHint(!result.achieved && retryCount >= 1 && progress.mode === "guided");
      setRetryCount(result.achieved ? 0 : retryCount + 1);
      setNotice(result.achieved ? "Conversation goal complete!" : "Try saying it another way, or ask for a hint.");
    }
    speak(result.reply, talking, true);
  };

  const microphone = () => {
    if (listening) { capture.stop(); return; }
    stopSpeech();
    setNotice("");
    capture.start({
      phase: setMicPhase,
      words: ([transcript]) => {
        setDraft(transcript.slice(0, 600));
        setNotice("Speech captured. Review your words, then send your reply.");
        requestAnimationFrame(() => draftRef.current?.focus());
      },
      error: reason => {
        setNotice(micMessages[reason] ?? micMessages.interrupted);
        setResponseMode("text");
        requestAnimationFrame(() => draftRef.current?.focus());
      },
    });
  };

  const claim = () => { if (storyTurnIn) {setReviewChoice(null);setReviewOpen(true);} };
  const interactWithStoryNpc = () => { if (storyTurnIn) claim(); else openConversation(); };
  const completeMission = () => {
    setReviewOpen(false);
    const index = progress.active;
    const updated = collectReward(progress);
    if (updated === progress) return;
    saveProgress(updated);
    setReward(index);
    stopSpeech();
    setTalking(null);
    setHint(false);
    setNotice("");
  };

  const exportProgress = () => {
    const content = {
      school: SCHOOL,
      exportedAt: new Date().toISOString(),
      ...progress,
      xp,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(content, null, 2)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "campusquest-tien-do.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    capture.cancel();
    stopSpeech();
    saveProgress({ ...freshProgress(), name: progress.name, avatar: progress.avatar, student: settings });
    setRetryReset(false);
    setTalking(null);
    setTab("explore");
    setNotice("");
    setMapVisible(true);
  };

  async function logout() {
    if (logoutBusy) return;
    setLogoutBusy(true);
    setLogoutError('');
    try {
      positionTracker.observe(worldRef.current?.currentPosition());
      const [locationSaved, progressSaved] = await Promise.all([positionTracker.flush(), flush()]);
      if (!locationSaved || !progressSaved) {
        setLogoutError('Hãy lưu tiến độ trước khi đăng xuất.');
        return;
      }
      await onLogout();
    } catch { setLogoutError('Chưa đăng xuất được. Hãy thử lại.'); }
    finally { setLogoutBusy(false); }
  }

  const conversationMessages = encounterHistory(progress.messages, talking, conversationTurns);
  useEffect(() => {
    if (!talking) { autoSpokenPlace.current=null; return; }
    if (autoSpokenPlace.current === talking) return;
    autoSpokenPlace.current=talking;
    speak(openingLine, talking, true);
  }, [talking, openingLine, speak]);
  function closeConversation() {
    setTalking(null);
    setHint(false);
    setResponseMode(null);
    capture.cancel();
    stopSpeech();
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".interact-button")?.focus());
  }
  useEffect(() => {
    if (!talking || modalOpen) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setTalking(null);
        capture.cancel();
        stopSpeech();
        requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".interact-button")?.focus());
      }
    };
    document.addEventListener("keydown", escape);
    const frame = requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".encounter-exit")?.focus());
    return () => { document.removeEventListener("keydown", escape); cancelAnimationFrame(frame); };
  }, [talking, modalOpen, stopSpeech, capture]);

  const npcLine = talking ? conversationMessages.findLast(m => m.role === "npc")?.text || openingLine : '';
  const lineMeaning = dialogueMeaning(npcLine);
  const deskSelection = registrationSelection && COMPETITIONS[registrationSelection.mode].station === competitionVenue ? registrationSelection : null;
  const questTitle = quest.title.split(" · ")[1] || quest.title;

  return (
    <StudentContext.Provider value={studentContext}>
    <div className={`campus-shell${talking ? " conversation-open" : ""}`}>
      <main className="campus-stage" aria-label={t("Khám phá khuôn viên")}>
        <div className="scene-layer" inert={(modalOpen && !photoOpen) || !!talking || swimOpen}>
          <World
            ref={worldRef}
            onNavigationReady={onNavigationReady}
            onPeers={setNearbyPeers}
            initialPosition={initialPosition}
            swimOpen={!!competitionView}
            competitionView={competitionView}
            onCompetition={venue=>{setCompetitionVenue(venue);setSwimOpen(true);}}
            avatar={progress.avatar}
            cadetRank={level.level}
            quizHistory={quizHistory}
            activeEquipment={exam?.equipment} equipmentSetting={equipmentSetting} studying={classStudy} wearingHeadset={!!lab}
            companion={progress.companion?.species} companionLevel={progress.companion?companionGrowth(progress.companion,xp).level:1}
            pets={progress.pets}
            stationPass={stationPass}
            residentMissions={progress.residentMissions}
            completedChallenges={progress.challenges}
            onResidentAccept={acceptResidentMission}
            onResidentStart={launchResidentMission}
            onResidentClaim={claimResidentMission}
            onStationQuiz={openStationQuiz}
            fieldwork={progress.fieldwork}
            workKind={physicalWork}
            workTool={workTool}
            onWorkCommit={value=>saveProgress({...progress,fieldwork:value})}
            onWorkFrame={updateWorkFrame}
            objective={storyIndex<0?goal?.place:undefined}
            storyTarget={storyChapter?storyPosition(storyChapter.location):undefined}
            onDistrictComplete={completeStation}
            conversation={talking}
            speaking={speaking}
            highQuality={highQuality}
            photoMode={photoOpen}
            panelBackdrop={modalOpen && !talking && !photoOpen && !swimOpen && !classStudy && !physicalWork && !exam?.equipment}
            enabled={!!progress.name && !modalOpen && !talking && !swimOpen}
            onNear={setNear}
            onInteract={target=>{if (target === "equipment") openEquipment(); else if (target === "listening") openListeningLab(); else if (target === "computer") openComputerExam(); else if (target === "reading") openPlacePractice({area:"garden",reading:true}); else if (!physicalWork) interactWithStoryNpc();}}
            onMove={updateMapPlayer}
            onAreaChange={setAreaName}
          />
        </div>
        {progress.name && !talking && !photoOpen && !physicalWork && !classStudy && !swimOpen && !placePractice && !exam?.equipment && (
          <div className={`campus-hud${mapVisible ? " hud-has-map" : ""}`} hidden={!!lab || !!exam} inert={modalOpen}>
            <div className="hud-left">
              <button className="player-badge" onClick={() => navigate("journey")} aria-label={t("Mở nhật ký và xem tiến độ")}>
                <Cadet variant={progress.avatar} small />
                <span className="player-identity">
                  <strong>{progress.name}</strong>
                  <small>{t("Cấp")} {level.level} <span>·</span> {xp} XP</small>
                  <progress className="player-level-progress" max={level.perLevel} value={level.earned} aria-label={`Còn ${level.remaining} XP để lên cấp ${level.level + 1}`}/>
                </span>
                <span className="hud-profile-link" aria-hidden="true">{t("Progress")} <Icon name="chevron" size={13}/></span>
              </button>
                <CampaignTracker onPractical={practicalStory} proof={!!storyChapter && hasStoryProof(storyChapter,campaign,{garden:!!progress.fieldwork?.garden.reported,duty:!!progress.fieldwork?.duty.reported})} nearby={storyNearby} state={progress.campaign} onOpen={openStory} onList={openStoryList} onTravel={travelStory}/>
              {reportResident && <button className="resident-report-link" onClick={()=>walkToResident(reportResident.kind)}>
                <Icon name="flag" size={16}/>{t('Report to')} {CHARACTER_PROFILES[reportResident.kind].name}
              </button>}
              <button ref={mobileHudTrigger} className="mobile-hud-toggle"
                aria-expanded={mobileHudOpen} aria-controls="campus-hud-activities"
                onClick={() => setMobileHudOpen(open => !open)}>
                <Icon name="leaf" size={17}/> {t("Other activities")} <Icon name="chevron" size={15}/>
              </button>
              <div className="hud-activities" id="campus-hud-activities" data-expanded={mobileHudOpen}>
                <button className="activities-launch" onClick={()=>navigate('phrasebook')}><Icon name="book" size={18}/>{t('My phrasebook')}</button>
                <button className="activities-launch" onClick={()=>openActivities()}><Icon name="leaf" size={18}/> {t("Cadet activities")} <Icon name="arrow" size={16}/></button>
                <button className="activities-launch" onClick={()=>setSportsJournal('daily')}><Icon name="clock" size={18}/>{t("Daily missions")} <small>{currentDaily(progress.daily,day).completed.length}/{dailyMissions(day).length}</small></button>
                <button className="activities-launch" onClick={()=>setRankingsOpen(true)}><Icon name="trophy" size={18}/>{t("Leaderboards")}</button>
                <button className="activities-launch" onClick={()=>setCompanionOpen(true)}><Icon name="leaf" size={18}/>{t('My companion')}<small>{level.level<5?t('Level')+' 5':!progress.companion?t('Adopt'):null}</small></button>
                <details className="hud-more-practice">
                  <summary><Icon name="chevron" size={15}/>{t("More practice")}</summary>
                  <button className="activities-launch" onClick={()=>openPlacePractice({area:near??EXPLORATION_ZONES.find(z=>z.name===areaName)?.id??'courtyard'})}><Icon name="book" size={16}/>{t("Practise English here")}</button>
                  <button className="activities-launch swim-race-launch" onClick={()=>setSportsJournal('venues')}><Icon name="trophy" size={16}/>{t("English competitions")}</button>
                  <button className="activities-launch" onClick={()=>navigate('journey')}><Icon name="chat" size={16}/>{t("Conversation practice")}</button>
                  {ACTIVITY_IDS.filter(id=>EXPLORATION_ZONES.find(z=>z.id===ACTIVITIES[id].zone)?.name===areaName).map(id=><button key={id} className="activities-launch" onClick={()=>openActivities(id)}><Icon name={ACTIVITIES[id].icon} size={16}/>{ACTIVITIES[id].title}</button>)}
                </details>
              </div>
            </div>

            <div className="hud-right">
              <div className="hud-actions" aria-label={t("Công cụ khuôn viên")}>
                <FriendsButton muted={modalOpen} onOpen={() => setFriendsOpen(true)}/>
                {has3D && <button className="hud-button photo-launch" ref={photoTrigger} onClick={openPhoto} aria-label={t("Mở máy ảnh")} title={t("Máy ảnh")}><Icon name="camera" size={20} /><span className="hud-tool-label">{t("Camera")}</span></button>}
                <button className="hud-button" onClick={() => setAtlasOpen(true)} aria-label={t("Mở bản đồ toàn trường")} title={t("Bản đồ toàn trường")}><Icon name="map" size={20} /><span className="hud-tool-label">{t("Map")}</span></button>
                <button className="hud-button" onClick={() => navigate("menu")} aria-label={t("Mở menu")} title={t("Menu")}><Icon name="menu" size={20} /><span className="hud-tool-label">{t("Menu")}</span></button>
              </div>
              {mapVisible && (
                <CampusMinimap peers={nearbyPeers} player={playerPosition} waypoint={atlasDestination} area={areaName} missionName={storyChapter?.place ?? (goal && PLACES[goal.place].english)} onOpen={()=>setAtlasOpen(true)}
                  target={playerPosition.route.at(-1) ?? (storyChapter ? storyPosition(storyChapter.location) : goal ? storyPosition(goal.place) : undefined)}/>
              )}
            </div>

            <div className="hud-area">
              <Icon name="target" size={16} />
              <span className="hud-area-name">{t(areaName)}</span>
              <small className="desktop-controls"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> {t("Di chuyển")}</small>
            </div>
            {registration && navigationReady && !classStudy && (
              <button ref={deskTrigger} className="interact-button sports-register" onClick={()=>worldRef.current?.openRegistration()}>
                <kbd>E</kbd><Icon name={SPORTS_VENUES[registration].icon} size={20}/> {t("Register at")} {t(SPORTS_VENUES[registration].name)}
              </button>
            )}
            {atClassroom && !near && !studyTravel && !levelMissionTravel && activityUnlocked('academy',progress.activities) && (
              <button className="interact-button" onClick={()=>openActivities('academy')}>
                <Icon name="book" size={19}/>{t("Take the classroom challenge")}
              </button>
            )}
            {areaName === 'Phòng ngoại ngữ' && !levelMissionTravel && (
              <button className="interact-button" onClick={()=>headset ? openListeningLab() : goToZone('language')}>
                {headset && <kbd>E</kbd>}<Icon name="headphones" size={19}/>{headset ? t('Put on headset')+' · '+headset.id : t('Walk to a headset')}
              </button>
            )}
            {areaName === 'Phòng tin học'  && !levelMissionTravel && (
              <button className="interact-button" onClick={()=>examStation ? openComputerExam() : goToZone('computer')}>
                {examStation && <kbd>E</kbd>}<Icon name="computer" size={19}/>{examStation ? t('Use computer')+' · '+examStation.id : t('Walk to a computer')}
              </button>
            )}
            {room && !levelMissionTravel && (
              <div className="interact-button workshop-controls" role="group" aria-label={t(room.english)}>
                {equipmentNames[room.kind].map(name=><button key={name} onClick={()=>{
                  if(tool?.name===name) openEquipment(); else runWhenReady(world=>world.goToEquipment(name));
                }}><Icon name={room.icon} size={17}/><span><small>{t(tool?.name===name?'Use equipment':'Walk to')}</small>{t(name)}</span></button>)}
                {room.kind==='music' && <button onClick={()=>setSongOpen(true)}><Icon name={room.icon} size={17}/>{t('Song challenge')}</button>}
                <button aria-label={t(room.title)} title={t(room.title)} onClick={()=>openPlacePractice({area:room.kind})}><Icon name="book" size={18}/></button>
              </div>
            )}
            {currentWorkshop && !room && (
              <button className="interact-button" onClick={()=>openPlacePractice({area:currentWorkshop.kind})}>
                <Icon name="book" size={19}/> {t(currentWorkshop.title)}
              </button>
            )}
            {nearReadingTable(playerPosition) && !levelMissionTravel && (
              <button className="interact-button" lang="en" onClick={()=>openPlacePractice({area:"garden",reading:true})}>
                <kbd>E</kbd><Icon name="book" size={19}/> {t("Read and practise English")}
              </button>
            )}
            {near && !registration && (
              <button className="interact-button" onClick={interactWithStoryNpc}>
                <kbd>E</kbd><Icon name="chat" size={19} /> {t(storyAction)} · {t(PLACES[near].npc)}
              </button>
            )}
            {has3D && <div className="camera-tools" aria-label={t("Camera")}>
              <button className="hud-button" onClick={() => worldRef.current?.zoom(0.15)} aria-label={t("Phóng to cảnh")} title={t("Phóng to")}><Icon name="plus" size={18} /></button>
              <button className="hud-button" onClick={() => worldRef.current?.zoom(-0.15)} aria-label={t("Thu nhỏ cảnh")} title={t("Thu nhỏ")}><Icon name="minus" size={18} /></button>
              <button className="hud-button" onClick={() => worldRef.current?.recenter()} aria-label={t("Đặt lại camera")} title={t("Đặt lại camera")}><Icon name="target" size={18} /></button>
            </div>}
            <p className="travel-notice" role="status">{t(notice)}</p>
          </div>
        )}
                {talking && (
                  <section className="encounter" lang={settings.language} aria-label={t('Talk to')+' '+dialogueName} data-speaking={speaking === talking} inert={modalOpen}>
                    <NpcPortrait place={talking}/>
                    <div className="encounter-topline">
                      <span><Icon name="target" size={16} /> {t(person.english)}</span>
                      <button className="encounter-exit" onClick={closeConversation}>
                        {t("Back to campus")} <Icon name="close" size={18} />
                      </button>
                    </div>
                    <div className="encounter-caption">
                      <div className="learning-objective"><span>{lesson.level.split(" · ")[0]}</span><strong>{encounterGoal ? t(encounterGoal.label) : (goal ? t(goal.label) : t("Mission complete"))}</strong><span>{progress.goals.length}/{quest.goals.length}</span></div>
                      <div className="encounter-speaker">
                        <div><strong>{dialogueName}</strong><span>{t(dialogueRole)}</span></div>{speaking === talking && <span className="encounter-turn">{t("Speaking")}</span>}
                        <button
                          onClick={() => {
                            setAutoVoiceMuted((muted) => !muted);
                            stopSpeech();
                          }}
                          className="icon-button auto-voice"
                          aria-label={t("Auto voice")}
                          aria-pressed={!autoVoiceMuted}
                          title={autoVoiceMuted ? t("Automatic voice off") : t("Automatic voice on")}
                        >
                          <Icon name={autoVoiceMuted ? "mute" : "sound"} size={18} />
                          <span>{t(autoVoiceMuted ? "Automatic voice off" : "Automatic voice on")}</span>
                        </button>
                      </div>
                      <div className="encounter-line" aria-live="polite" aria-atomic="true">
                        <p lang="en">{npcLine}</p>
                        <button className="replay-button" disabled={listening} onClick={() => speak(npcLine, talking)} aria-label={t("Replay reply")}><Icon name="sound" size={20} /></button>
                      </div>
                      {conversationMessages.at(-2)?.role === "student" && <p className="encounter-your-line">{t("You:")} {conversationMessages.at(-2)?.text}</p>}
                      {turnFeedback && <div className={`learning-feedback learning-${turnFeedback}`} role="status"><strong>{turnFeedback === "success" ? t("Message understood") : t("Keep practising")}</strong><span>{turnFeedback === "success" ? t("You completed a real communication goal. Listen for your next step.") : t(lesson.tip)}</span></div>}
                      {lineMeaning && <div className="learning-support"><button aria-expanded={practiceFirst} onClick={()=>{if(!practiceFirst) remember({en:npcLine,vi:lineMeaning});setPracticeFirst(!practiceFirst);}}>{t(practiceFirst?'Hide meaning':'Save and show meaning')}</button>{practiceFirst && <p lang="vi">{lineMeaning}</p>}</div>}
                      {near !== talking && <p className="inline-notice">{t('Move closer to continue this conversation.')}</p>}
                      {hint && encounterGoal && <div className="encounter-hint" id="encounter-hint"><Icon name="bulb" size={20}/><p>{conversationClue(encounterGoal.id, settings.language)}</p></div>}
                      {responseMode && encounterGoal && !finished && <form className="encounter-form" onSubmit={send}>
                        {listening && <span className="voice-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>}
                        <input ref={draftRef} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={listening ? t("Listening…") : responseMode === "voice" ? t("Review your words, then send…") : t("Type your reply…")} aria-label={t("Your English reply")} maxLength={600} disabled={near !== talking || listening} />
                        <button type="submit" disabled={!draft.trim() || near !== talking || listening} aria-label={t("Send reply")}><Icon name="send" size={20} /><span>{t("Send")}</span></button>
                      </form>}
                      {storyTurnIn && talking === destination ? <button className="encounter-claim" onClick={claim}><Icon name="trophy" size={22} /> {t("Mission complete · Quick review")} <Icon name="arrow" size={20} /></button> : !allDone && encounterGoal && <div className="encounter-options" aria-label={t("Reply options")}>
                        <button onClick={() => setHint(true)} aria-expanded={hint} aria-controls="encounter-hint" className={hint ? "option-active" : ""} disabled={!encounterGoal || hint} title={!encounterGoal ? "Hints are available at your current quest character" : t("Show hint")}><Icon name="bulb" size={19} /><span>{t("Hint")}</span></button>
                        <button onClick={() => { setResponseMode("voice"); microphone(); }} aria-pressed={listening} className={listening ? "option-listening" : responseMode === "voice" ? "option-active" : ""} disabled={near !== talking || micPhase === "checking"}><Icon name="mic" size={23} /><span>{t(micPhase === "starting" ? "Cancel mic" : micPhase === "checking" ? "Checking…" : listening ? "Stop mic" : "Speak")}</span></button>
                        <button onClick={() => { capture.cancel(); setResponseMode("text"); requestAnimationFrame(() => draftRef.current?.focus()); }} className={responseMode === "text" ? "option-active" : ""} disabled={near !== talking}><Icon name="chat" size={23} /><span>{t("Type")}</span></button>
                      </div>}
                      {destination && destination !== talking && <button className="learning-next-stop" onClick={()=>goTo(destination)}>{t("Walk to")} {t(PLACES[destination].english)} <Icon name="arrow" size={18}/></button>}
                      <div className="encounter-footer"><span role="status">{t(notice) || (allDone ? t("Conversation practice complete.") : "")}</span><button onClick={() => setShowHistory(!showHistory)} aria-expanded={showHistory}>{showHistory ? t("Hide history") : t("History")}<Icon name="clock" size={14} /></button></div>
                      {showHistory && <div className="encounter-history" role="log" aria-label={t("Conversation history")} ref={messagesRef}><p><strong>{dialogueName}</strong><span lang="en">{openingLine}</span></p>{conversationMessages.map((m, i) => <p key={i}><strong>{m.role === "npc" ? dialogueName : t("You")}</strong>{m.text}</p>)}</div>}
                    </div>
                  </section>
                )}
      </main>

      {photoOpen && (
        <CampusPhotoMode
          onPose={progress.avatar===0?name=>worldRef.current?.posePhoto(name):undefined}
          area={areaName}
          onClose={closePhoto}
          onLight={(light) => worldRef.current?.lightPhoto(light)}
          onFrame={(wholeCampus) => worldRef.current?.framePhoto(wholeCampus)}
          onAdjust={(adjustment) => worldRef.current?.adjustPhoto(adjustment)}
          onCapture={(format) => worldRef.current?.capturePhoto(format) ?? Promise.resolve(null)}
        />
      )}
      {companionOpen && <CompanionPanel pet={progress.companion} level={level.level} xp={xp} onClose={()=>setCompanionOpen(false)} onAdopt={species=>{
        const pet=adoptCompanion(species,xp,progress.companion);
        if(pet && pet!==progress.companion)saveProgress({...progress,companion:pet});
      }}/>}
      {songOpen && <SongChallenge best={progress.songBest} onClose={()=>setSongOpen(false)} onFinish={score=>saveReward({...progress,
        songBest:Math.max(progress.songBest??0,score), challenges:passedClassroomQuiz(score,song.questions.length)?completeChallenge(progress.challenges,'song/twinkle'):progress.challenges,
        daily:classroomDaily(progress.daily,campusDay(Date.now()),score,song.questions.length)})}/>}
      {lab && <ListeningLab station={lab.station} items={lab.items} initialDraft={lab.draft} onSave={listeningDraft=>saveProgress({...progress,listeningDraft})} previous={progress.listeningLab?.[lab.items[0].tier]} onFinish={finishListeningLab} onExit={()=>setLab(null)}/>}
      {exam && <ComputerExam initialAnswers={exam.initialAnswers}
        onSave={exam.equipment ? undefined : answers=>saveProgress({...progress,computerAttempt:computerAttempt(exam.tier,exam.items,answers)})}
        onRestart={exam.equipment ? undefined : ()=>startComputerExam(exam.station)} station={exam.station} equipment={exam.equipment} onOperate={setEquipmentSetting} tier={exam.tier} items={exam.items} best={exam.equipment ? progress.equipmentScores?.[exam.equipment]?.best : progress.computerExams?.[exam.tier]?.best} onFinish={finishComputerExam} onClose={()=>setExam(null)}/>}
      {placePractice&&<PlacePractice key={`${placePractice.area}-${placePractice.feeding??placePractice.work??placePractice.station??placePractice.resident??''}`}
        area={placePractice.area} feeding={placePractice.feeding} care={progress.pets??{}}
        mission={placePractice.mission} resident={placePractice.resident} tier={placePractice.tier} questions={placePractice.questions}
        purpose={placePractice.reading?'reading':placePractice.work?'work':placePractice.station?'rescue':undefined}
        onExit={closePlacePractice} onFeed={pet=>{
          const station = PETS[pet].station;
          if (hasStationPass(stationPass, station)) {
            setPlacePractice(null);
            walkToPractice(station);
          } else openStationQuiz(station);
        }}
        onComplete={()=>completePlacePractice(Date.now())}/>}
      {sportsJournal&&<SportsJournal kind={sportsJournal} day={day} progress={progress.daily} onClose={()=>setSportsJournal(null)} onWalk={walkToRegistration} onQuiz={()=>{setSportsJournal(null);goToZone('computer');}}/>}
      {friendsOpen&&<FriendsPanel username={account.username} onClose={()=>setFriendsOpen(false)} onRace={race=>{
        setInvitedRace(race);
        setFriendsOpen(false);
        walkToRegistration(COMPETITIONS[race.mode].station);
      }}/>}
      {swimOpen&&<CompetitionArena name={progress.name} avatar={progress.avatar} venue={competitionVenue} cadetRank={level.level} syncProgress={flush} quizHistory={quizHistory}
        registrationSelection={deskSelection}
        invitation={!deskSelection && invitedRace && COMPETITIONS[invitedRace.mode].station === competitionVenue ? invitedRace : null}
        onBrowseEvents={()=>setInvitedRace(null)}
        onInvitationJoined={id=>{
          setInvitedRace(previous=>previous?.id===id?null:previous);
          void sendFriendsAction({action:'dismiss-invite',id}).catch(()=>{});
        }}
        onView={setCompetitionView} onExit={closeSwim} onFinish={completeDaily}/>}
      {physicalWork&&<FieldworkHud waiting={!navigationReady} returnToMission={returnToStory} key={physicalWork} kind={physicalWork} value={progress.fieldwork||freshFieldwork()} tool={workTool} frame={workFrame} saveAvailable={saveAvailable} onTool={tool=>{worldRef.current?.holdWork(false);setWorkTool(tool);}} onGo={id=>worldRef.current?.goToWork(id)} onHold={hold=>worldRef.current?.holdWork(hold)} onOverview={wide=>worldRef.current?.viewWork(wide)} onExit={leaveWork} onReplay={()=>{worldRef.current?.holdWork(false);const replay=replayFieldwork(progress,physicalWork);saveProgress(replay);setWorkTool('hands');const t=nextWorkTask(replay.fieldwork,physicalWork);if(t)worldRef.current?.goToWork(t.station);}} onReport={text=>{if(!workFrame.near)return false;const updated=reportWork(progress,physicalWork,text);if(updated===progress)return false;recordResidentTask(updated,{type:'work',work:physicalWork});return true;}}/>}
      {travelingMission && levelMissionTravel && !physicalWork && !modalOpen && !swimOpen && !talking && <div className="study-arrival level-mission-arrival" lang="en">
        <p>{travelingMission.title} · {travelingMission.place}</p>
        <button className="activity-button" disabled={!nearStoryLocation(travelingMission.area,playerPosition) || level.level < travelingMission.level}
          onClick={()=>startLevelMission(levelMissionTravel)}>{t("Start mission quiz")}</button>
        <button className="activity-back" onClick={()=>setLevelMissionTravel(null)}>{t("Cancel")}</button>
      </div>}
      {studyTravel&&!physicalWork&&<div className="study-arrival"><p role="status">{t(atClassroom ? "You are at the test desk. Open the challenge when you are ready." : "Follow the route to the test desk in Classroom A1.")}</p><button className="activity-button" disabled={!atClassroom} onClick={()=>{setStudyTravel(false);openActivities('academy');}}>{t("Take the classroom challenge")}</button><button className="activity-back" onClick={()=>setStudyTravel(false)}>{t("Cancel")}</button></div>}
      {storyOpen&&<CampaignJournal initialList={storyOpen==='list'} onAccept={id=>{const next=acceptStory(campaign,id,storyNearby);if(next!==campaign)saveProgress({...progress,campaign:next});}} progress={progress} nearby={storyNearby} saveAvailable={saveAvailable} onClose={()=>{setStoryOpen(false);stopClassroomVoice();}} onTravel={travelStory} onPractical={practicalStory}
        onAnswer={(chapter,word)=>{const result=answerStory(campaign,chapter,word,storyNearby);if(result.state!==campaign)saveProgress({...progress,campaign:result.state});return result.correct;}}
        onHint={chapter=>{const next=hintStory(campaign,chapter);if(next!==campaign)saveProgress({...progress,campaign:next});}}
        onRetry={chapter=>saveProgress({...progress,campaign:retryStory(campaign,chapter)})}
        onFinish={(chapter,word)=>{const next=finishStory(campaign,chapter,word,storyNearby,{garden:!!progress.fieldwork?.garden.reported,duty:!!progress.fieldwork?.duty.reported});if(next===campaign)return false;saveProgress({...progress,campaign:next});return true;}}/>}
      {activityOpen&&<CampusActivities onStudy={setClassStudy} onFieldwork={prepareFieldwork} inClassroom={atClassroom} onStudyTravel={()=>{closeActivities();setLevelMissionTravel(null);setStudyTravel(true);goToZone('classrooms');}}
        level={level.level} onLevelMission={startLevelMission} quizHistory={quizHistory}
        onWalkToResident={id=>{closeActivities();walkToResident(id);}}
        onWalkToBeam={()=>{
          closeActivities();
          setMobileHudOpen(false);
          setStudyTravel(false);
          setLevelMissionTravel(null);
          walkToPractice('balance');
        }} progress={progress} saveAvailable={saveAvailable} initial={activityInitial} onClose={closeActivities} onTravel={zone=>{closeActivities();goToZone(zone);}} onComplete={(id,answers,quizTier)=>saveReward(finishActivity(progress,id,answers,quizTier))}/>}

      {tab === "phrasebook" && <Phrasebook onClose={()=>navigate("explore")}/>}

      {tab === "menu" && (
        <div className="modal-backdrop">
          <section className="pause-menu" role="dialog" aria-modal="true" aria-labelledby="menu-title">
            <button className="modal-close icon-button" onClick={() => navigate("explore")} aria-label={t("Đóng menu")}><Icon name="close" /></button>
            <h2 id="menu-title">{t("Tạm dừng")}</h2>
            <button className="primary-button full-width" onClick={() => navigate("explore")}>{t("Tiếp tục chơi")} <Icon name="arrow" size={18} /></button>
            <LanguageSelect/>
            <div className="pause-list">
              <button onClick={()=>navigate("phrasebook")}><Icon name="book"/>{t('My phrasebook')}</button>
              <button onClick={() => navigate("journey")}><Icon name="book" /> {t("Nhật ký nhiệm vụ")}</button>
              <button onClick={()=>openActivities()}><Icon name="leaf"/> {t("Cadet activities")}</button>
              <button onClick={() => { setTab("explore"); setHelp(true); }}><Icon name="info" /> {t("Hướng dẫn chơi")}</button>
            </div>
            <details className="student-extras"><summary>{t("More options")}</summary><div className="pause-list">
              <button onClick={() => navigate("teacher")}><Icon name="school" /> {t("Góc giáo viên")}</button>
              <Link href="/character-study" className="character-study-link"><Icon name="users" /> {t("Dàn nhân vật 3D")}</Link>
              <button onClick={() => { setTab("explore"); setArtGallery(true); }}><Icon name="image" /> {t("Bộ sưu tập hình ảnh")}</button>
              <button onClick={() => { navigate("explore"); setMobileHudOpen(false); if(has3D) worldRef.current?.overview(); else setAtlasOpen(true); }}><Icon name="compass" /> {t(has3D?"Xem toàn cảnh 3D":"Campus atlas")}</button>
              <button className="minimap-setting" onClick={() => setMapVisible(!mapVisible)} aria-pressed={mapVisible}><Icon name="map" /> {t("Bản đồ nhỏ")} <span>{mapVisible ? t("Bật") : t("Tắt")}</span></button>
              {has3D && <button onClick={() => setHighQuality((quality) => !quality)}><Icon name="leaf" /> {t("Đồ họa")} <span>{highQuality ? t("Chi tiết") : t("Nhẹ")}</span></button>}
              <button onClick={toggleFullscreen}><Icon name="fullscreen" /> {fullscreen ? t("Thoát toàn màn hình") : t("Bật toàn màn hình")}</button>
            </div>
            </details>
            <div className="account-menu-state">
              <strong>{t("Tài khoản ·")} {account.username}</strong>
              <p className="save-status" role="status">{t(SYNC_LABELS[sync])}</p>
              <div className="account-menu-actions">
                {sync === 'offline' && <button className="outline-button" onClick={() => void flush()}>{t("Thử lưu lại")}</button>}
                {sync === 'conflict' && <>
                  <button className="outline-button" onClick={() => resolveConflict(false)}>{t("Dùng tiến độ máy chủ")}</button>
                  <button className="outline-button" onClick={() => resolveConflict(true)}>{t("Lưu tiến độ thiết bị này")}</button>
                </>}
                <button className="outline-button" disabled={logoutBusy} onClick={() => void logout()}>{t("Đăng xuất")}</button>
              </div>
              {logoutError && <p className="save-status" role="alert">{logoutError}</p>}
            </div>
          </section>
        </div>
      )}

      {tab === "journey" && (
        <div className="modal-backdrop">
          <section className="quest-journal" role="dialog" aria-modal="true" aria-labelledby="journal-title">
            <button className="modal-close icon-button" onClick={() => navigate("explore")} aria-label={t("Đóng nhật ký")}><Icon name="close" /></button>
            <header className="journal-heading">
              <h2 id="journal-title">{t("Nhật ký nhiệm vụ")}</h2>
              <span>{progress.completed.length}/{QUESTS.length} {t("hoàn thành")} <b><Icon name="star" size={14} />{xp} XP</b></span>
            </header>
            <div className="journal-layout">
              <div className="journal-brief">
                <h3 lang="en">{allDone ? t("English Discovery Day") : questTitle}</h3>
                <button className="activity-back" onClick={()=>openActivities()}>{t("Cadet activities")} <Icon name="arrow" size={16}/></button>
                <p>{allDone ? t("Conversation practice complete.") : t(quest.description)}</p>
                {!allDone && <>
                  <ol className="journal-goals">
                    {quest.goals.map((objective) => {
                      const done = progress.goals.includes(objective.id);
                      return <li key={objective.id} className={done ? "is-complete" : ""} aria-current={goal?.id === objective.id ? "step" : undefined}>
                        <Icon name={done ? "check" : "target"} size={17} /> {goal?.id===objective.id ? <button className="journal-route" onClick={()=>goTo(objective.place)}>{t(objective.label)} <Icon name="arrow" size={15}/></button> : t(objective.label)}
                      </li>;
                    })}
                  </ol>
                  <details className="journal-words">
                    <summary>{t("Câu mẫu và từ vựng")}</summary>
                    <strong lang="en">{lesson.skill}</strong>
                    <p lang="en">{lesson.pattern}</p>
                    <ul>{lesson.words.map((word) => <li key={word}>{word}</li>)}</ul>
                  </details>
                  <button className="primary-button full-width" onClick={() => {
                    if (storyTurnIn) { setTab("explore"); claim(); }
                    else if (destination) goTo(destination);
                  }}>
                    {storyTurnIn ? t("Mission complete · Quick review") : destination && t("Walk to") + " " + t(PLACES[destination].english)}
                    <Icon name="arrow" size={18} />
                  </button>
                </>}
              </div>
              <div className="journal-record">
                <ol className="journal-missions">
                  {QUESTS.map((mission, index) => {
                    const done = progress.completed.includes(index);
                    return <li key={mission.title} aria-current={!allDone && index === progress.active ? "step" : undefined}>
                      <Icon name={done ? "check" : index === progress.active ? "compass" : "lock"} size={18} />
                      <span>
                        <strong lang="en">{mission.title.replace(/^\d+ · /, "")}</strong>
                        <small>{done ? t(mission.badge) : index === progress.active ? t("Đang thực hiện") : mission.minutes}</small>
                      </span>
                      <span>+{mission.xp} XP</span>
                    </li>;
                  })}
                </ol>
                <section className="journal-inventory" aria-label={t("Hành trang")}>
                  <h3>{t("Hành trang")}</h3>
                  <ul>
                    <li><span className="inventory-art" /> {t("Ba lô")}</li>
                    <li className={progress.completed.includes(2) ? "" : "item-locked"}><span className="inventory-art" aria-hidden="true">{!progress.completed.includes(2) && <Icon name="lock" size={21} />}</span> {t("Sách")}{!progress.completed.includes(2) && <small>{t("Chưa mở")}</small>}</li>
                    <li className={progress.completed.includes(4) ? "" : "item-locked"}><span className="inventory-art" aria-hidden="true">{!progress.completed.includes(4) && <Icon name="lock" size={21} />}</span> {t("Đồ ăn")}{!progress.completed.includes(4) && <small>{t("Chưa mở")}</small>}</li>
                  </ul>
                </section>
              </div>
            </div>
          </section>
        </div>
      )}

        {tab === "teacher" && (
          <div className="modal-backdrop">
          <section className="teacher-page" role="dialog" aria-modal="true" aria-labelledby="teacher-title" inert={retryReset}>
            <button className="modal-close icon-button" onClick={() => navigate("explore")} aria-label="Đóng góc giáo viên"><Icon name="close" /></button>
            <div className="page-heading">
              <div>
                <h2 id="teacher-title">{t("Góc giáo viên")}</h2>
                <p>
                  Dữ liệu của một học viên trên trình duyệt này; chưa có quản lý
                  lớp hay tài khoản trực tuyến.
                </p>
              </div>
              <button className="outline-button" onClick={exportProgress}>
                <Icon name="download" size={17} />
                Xuất tiến độ JSON
              </button>
            </div>
            <div className="teacher-stats">
              <article className="panel">
                <span>Học viên trên thiết bị</span>
                <strong>{progress.name || "Chưa bắt đầu"}</strong>
              </article>
              <article className="panel">
                <span>Nhiệm vụ đã hoàn thành</span>
                <strong>
                  {progress.completed.length}
                  <small> / 6</small>
                </strong>
              </article>
              <article className="panel">
                <span>Lượt luyện tiếng Anh đã lưu</span>
                <strong>
                  {progress.messages.filter((m) => m.role === "student").length}
                </strong>
              </article>
              <article className="panel">
                <span>Điểm kinh nghiệm</span>
                <strong>
                  {xp}
                  <small> XP</small>
                </strong>
              </article>
            </div>
            <div className="teacher-grid">
              <section className="panel teacher-settings"><h2>Hoạt động thực hành</h2><ul>{ACTIVITY_IDS.map(id=><li key={id}>{ACTIVITIES[id].title}: {progress.activities?.[id]?`${progress.activities[id]!.best}/100 · ${progress.activities[id]!.attempts} lượt · ${progress.activities[id]!.passed?'Đã qua':'Cần luyện thêm'}`:'Chưa làm'}</li>)}</ul></section>
              <section className="panel teacher-settings">
                <h2>Thiết lập buổi luyện</h2>
                <p>Chọn mức hỗ trợ phù hợp với học viên.</p>
                <label
                  className={`mode-option ${progress.mode === "guided" ? "mode-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="mode"
                    checked={progress.mode === "guided"}
                    onChange={() =>
                      saveProgress({ ...progress, mode: "guided" })
                    }
                  />
                  <span>
                    <strong>Làm quen</strong>
                    <small>{t("Xem gợi ý ngắn rồi tự nói hoặc gõ câu trả lời.")}</small>
                  </span>
                </label>
                <label
                  className={`mode-option ${progress.mode === "independent" ? "mode-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="mode"
                    checked={progress.mode === "independent"}
                    onChange={() =>
                      saveProgress({ ...progress, mode: "independent" })
                    }
                  />
                  <span>
                    <strong>Tự chủ</strong>
                    <small>Học viên chủ động nói, bấm xin gợi ý khi cần.</small>
                  </span>
                </label>
                <div className="teacher-note">
                  <Icon name="info" size={20} />
                  <p>
                    Nhân vật dùng kịch bản và quy tắc nhận câu mẫu. Kết quả này
                    phản ánh tiến độ bản mẫu, chưa phải đánh giá năng lực nói
                    hay phát âm.
                  </p>
                </div>
                <button
                  className="text-danger"
                  onClick={() => setRetryReset(true)}
                >
                  <Icon name="reset" size={16} />
                  Bắt đầu hành trình mới
                </button>
              </section>
              <section className="panel transcript-panel">
                <div className="section-top">
                  <h2>Nhật ký hội thoại</h2>
                  <span className="subtle-count">Tối đa 80 tin nhắn</span>
                </div>
                {progress.messages.length ? (
                  <div className="teacher-transcript">
                    {progress.messages.map((m, index) => (
                      <div key={index}>
                        <span
                          className={
                            m.role === "student" ? "student-label" : "npc-label"
                          }
                        >
                          {m.role === "student"
                            ? progress.name
                            : t(PLACES[m.place].npc)}
                          <small>{PLACES[m.place].name}</small>
                        </span>
                        <p>{m.text}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-transcript">
                    <Icon name="book" size={40} />
                    <h3>Hành trình sắp bắt đầu</h3>
                    <p>
                      Các câu đã gửi sẽ xuất hiện tại đây. Bản mẫu chưa thu âm
                      hoặc lưu tệp âm thanh.
                    </p>
                    <button
                      className="primary-button"
                      onClick={() => setTab("explore")}
                    >
                      {t("Vào khuôn viên")}
                      <Icon name="arrow" size={17} />
                    </button>
                  </div>
                )}
              </section>
            </div>
          </section>
          </div>
        )}

      {reward !== null && (
        <div className="modal-backdrop">
          <section
            className="reward-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reward-title"
          >
            <div className="reward-sparkles" aria-hidden="true">
              ✦<span>✧</span>✦
            </div>
            <div className="reward-confetti" aria-hidden="true">
              {Array.from({ length: 28 }, (_, i) => (
                <span
                  key={i}
                  style={{
                    left: `${i * 3.7}%`,
                    animationDelay: `${(i % 7) * 0.12}s`,
                    background: i % 2 ? "#f2d17e" : "#77935f",
                  }}
                />
              ))}
            </div>
            <div className="reward-trophy">
              <span className="item-art item-trophy" />
            </div>

            <button className="modal-close icon-button" aria-label={t("Back to campus")} onClick={()=>setReward(null)}><Icon name="close"/></button>
            <h2 id="reward-title">{t(allDone ? "Conversation practice complete." : "Mission complete")}</h2>
            <p lang="en">{QUESTS[reward].title}</p>
            <div className="earned-badge">
              <Icon name="star" size={20} />
              <strong>+{QUESTS[reward].xp} XP</strong>
              <span>{t(QUESTS[reward].badge)}</span>
            </div>
            <div className="learning-feedback">
              <h3>{t("Keep this phrase")}</h3>
              <p lang="en">{LESSONS[reward].pattern}</p>
              {goal && <p>{t("Next task")} · {t(goal.label)}</p>}
            </div>
            <button className="primary-button full-width" autoFocus onClick={() => {
              setReward(null);
              if (destination && destination === near) openConversation();
              else if (destination) goTo(destination);
            }}>
              {destination ? t(near === destination ? "Talk to" : "Walk to") + " " + t(PLACES[destination].npc) : t("Back to campus")}
              <Icon name="arrow" size={18} />
            </button>
          </section>
        </div>
      )}

      {help && (
        <div className="modal-backdrop">
          <section
            className="help-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
          >
            <button
              className="modal-close icon-button"
              autoFocus
              onClick={() => setHelp(false)}
              aria-label={t("Close")}
            >
              <Icon name="close" />
            </button>
            <span className="help-emblem">
              <Icon name="compass" size={35} />
            </span>
            <h2 id="help-title">{t('How to play')}</h2>
            <MissionGuide/>
            <ol>
              <li><strong>{t('Walk to mission')}</strong><span>{t('Tap the mission under your name. Your character walks there. Tap it again when you arrive.')}</span></li>
              <li><strong>{t('Speak in English')}</strong><span>{t('Listen to the character. Tap Speak or Type and answer in your own words.')}</span></li>
              <li><strong>{t('My phrasebook')}</strong><span>{t('Tap Show meaning to save a phrase. Open your phrasebook in the menu to practise it again.')}</span></li>
            </ol>
            <button
              className="primary-button full-width"
              onClick={() => setHelp(false)}
            >
              {t("Got it")}
              <Icon name="arrow" size={17} />
            </button>
          </section>
        </div>
      )}

      {reviewOpen && <div className="modal-backdrop"><section className="learning-review" role="dialog" aria-modal="true" aria-labelledby="review-title" lang={settings.language}><button className="modal-close icon-button" aria-label={t("Close review")} onClick={()=>setReviewOpen(false)}><Icon name="close" /></button><span className="review-book"><Icon name="book" size={28}/></span><h2 id="review-title">{t("Before your next adventure")}</h2><p lang="en">{lesson.question}</p><div className="review-choices" lang="en">{lesson.choices.map((choice,i)=><button key={choice} aria-pressed={reviewChoice===i} onClick={()=>setReviewChoice(i)} className={reviewChoice===i ? i===lesson.answer ? "review-correct":"review-retry":""}>{choice}</button>)}</div>{reviewChoice!==null && <p className="review-explanation" role="status">{reviewChoice===lesson.answer ? t("That’s right.") + " " + t(lesson.tip) : t("Think about what you heard and try again.")}</p>}<div className="review-takeaway"><strong>{t("Keep this phrase")}</strong><p>{lesson.pattern}</p></div><button className="primary-button full-width" disabled={reviewChoice!==lesson.answer} onClick={completeMission}>{t("Collect")} {quest.xp} {t("XP & continue")} <Icon name="arrow" size={18}/></button></section></div>}

      {rankingsOpen && <CampusLeaderboards avatar={progress.avatar} nickname={progress.name} cadetRank={level.level} onPractice={selection=>{setRankingsOpen(false);walkToRegistration(COMPETITIONS[selection.mode].station,selection);}} flush={flush} onClose={()=>setRankingsOpen(false)}/>}
      {atlasOpen && <CampusMap peers={nearbyPeers} player={playerPosition} progress={progress} onSelect={setAtlasDestination}
        storyLocation={storyChapter?.location ?? goal?.place} onPlace={goTo} onZone={goToZone}
        onResident={walkToResident}
        onClose={()=>setAtlasOpen(false)} onOverview={has3D?()=>{
          setAtlasOpen(false);setMobileHudOpen(false);worldRef.current?.overview();
        }:undefined}/>}

      {artGallery && (
        <div className="modal-backdrop gallery-backdrop">
          <section
            className="art-gallery"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-title"
          >
            <button
              className="modal-close icon-button"
              autoFocus
              onClick={() => setArtGallery(false)}
              aria-label="Đóng bộ sưu tập"
            >
              <Icon name="close" />
            </button>
            <h2 id="gallery-title">{t("Bộ sưu tập hình ảnh")}</h2>
            <p>
              Hình ảnh được tạo riêng cho hành trình tại Phân hiệu 1. Chọn một
              hình để tải bản chi tiết.
            </p>
            <div className="art-gallery-grid">
              {[
                {
                  key: "campus-world-map",
                  title: "Toàn cảnh ngôi trường",
                  type: "Tranh bản đồ khám phá",
                },
                {
                  key: "campus-rooms-atlas",
                  title: "Những góc trường thân quen",
                  type: "Sáu tranh ý tưởng nội thất",
                },
                {
                  key: "chibi-campus-keyart",
                  title: "Một ngày mới ở Phân hiệu 1",
                  type: "Tranh ý tưởng khuôn viên",
                },
                {
                  key: "highlands-horizon",
                  title: "Bình minh miền cao nguyên",
                  type: "Phông cảnh",
                },
                {
                  key: "chibi-minh-expressions",
                  title: "Minh · Bạn học hướng dẫn",
                  type: "Bốn biểu cảm chibi",
                },
                {
                  key: "chibi-linh",
                  title: "Linh · Học viên mới",
                  type: "Chân dung nhân vật",
                },
                {
                  key: "chibi-lan-expressions",
                  title: "Cô Lan · Thư viện",
                  type: "Bốn biểu cảm chibi",
                },
                {
                  key: "chibi-hung-expressions",
                  title: "Chú Hùng · Căng tin",
                  type: "Bốn biểu cảm chibi",
                },
                {
                  key: "reward-atlas",
                  title: "Hành trang khám phá",
                  type: "Sáu vật phẩm và phần thưởng",
                },
                {
                  key: "courtyard-paving",
                  title: "Những bước chân đầu tiên",
                  type: "Chất liệu sân trường",
                },
              ].map((art) => (
                <a
                  key={art.key}
                  href={`/art/${art.key}.png`}
                  download
                  className={`gallery-card gallery-${art.key}`}
                >
                  <div>
                    {art.key.endsWith("walk") ? (
                      <span
                        role="img"
                        aria-label={art.title}
                        className={`sprite-preview ${art.key === "linh-walk" ? "sprite-linh" : ""}`}
                      />
                    ) : (
                      <Image
                        src={`/art/${art.key}.png`}
                        alt={art.title}
                        width={560}
                        height={350}
                      />
                    )}
                  </div>
                  <span>{art.type}</span>
                  <strong>
                    {art.title}
                    <Icon name="download" size={16} />
                  </strong>
                </a>
              ))}
            </div>
            <small>
              Nhân vật và bố trí khuôn viên trong game là mô phỏng sáng tạo.
            </small>
          </section>
        </div>
      )}

      {retryReset && (
        <div className="modal-backdrop">
          <section
            className="reset-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-title"
          >
            <h2 id="reset-title">Bắt đầu hành trình mới?</h2>
            <p>
              Nhiệm vụ, huy hiệu và nhật ký hội thoại trong tài khoản sẽ được đặt lại. Em có thể xuất tiến độ trước khi bắt đầu lại.
            </p>
            <div className="reset-actions">
              <button
                className="outline-button"
                autoFocus
                onClick={() => setRetryReset(false)}
              >
                Giữ hành trình
              </button>
              <button className="primary-button" onClick={reset}>
                Bắt đầu lại
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
    </StudentContext.Provider>
  );
}
