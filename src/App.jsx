import { useCallback, useEffect, useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { AppShell } from "./components/UI";
import { EMPTY_CONTEXT } from "./data/options";
import { requestIntervention } from "./domain/intervention";
import { contextSchema } from "./domain/schemas";
import { CompanionScreen } from "./screens/Companion";
import { HistoryScreen } from "./screens/History";
import { HomeScreen, SignInScreen } from "./screens/Home";
import {
  CaregiverJourney,
  HelpJourney,
  NotFound,
  PlanJourney,
} from "./screens/Journeys";
import { ResultScreen } from "./screens/Result";
import {
  ActivationSafety,
  CaregiverSafetyScreen,
  EmergencyScreen,
  ResourcesScreen,
  SettingsScreen,
} from "./screens/SafetyAndLibrary";
import {
  deletePlan,
  getIdentityToken,
  listPlans,
  observeUser,
  readResiliencePlan,
  savePlan,
  saveSummary,
  signIn,
  signOut,
} from "./services/firebase";

function ActivationRoute({ plans, updateContext, onActivate }) {
  const { planId } = useParams();
  const plan =
    plans.find((item) => item.id === planId) ||
    (readResiliencePlan()?.id === planId ? readResiliencePlan() : null);
  return (
    <ActivationSafety
      onActivate={onActivate}
      plan={plan}
      updateContext={updateContext}
    />
  );
}

function ActivePlanRoute({ plans, currentIntervention, context }) {
  const { planId } = useParams();
  const plan = plans.find((item) => item.id === planId);
  const intervention = currentIntervention || plan?.intervention;
  return (
    <ResultScreen
      activation
      context={plan?.context || context}
      intervention={intervention}
      saveState="saved"
    />
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(undefined);
  const [authError, setAuthError] = useState("");
  const [context, setContext] = useState(EMPTY_CONTEXT);
  const [intervention, setIntervention] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [saveState, setSaveState] = useState("idle");
  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(false);

  const updateContext = useCallback((patch) => {
    setContext((current) => ({ ...current, ...patch }));
  }, []);

  const loadPlans = useCallback(async (activeUser) => {
    if (!activeUser) {
      setPlans([]);
      return;
    }
    setPlansLoading(true);
    try {
      setPlans(await listPlans(activeUser.uid));
    } catch {
      const resilience = readResiliencePlan();
      setPlans(resilience ? [resilience] : []);
    } finally {
      setPlansLoading(false);
    }
  }, []);

  useEffect(
    () =>
      observeUser((activeUser) => {
        setUser(activeUser);
        loadPlans(activeUser);
      }),
    [loadPlans],
  );

  async function handleSignIn() {
    setAuthError("");
    try {
      const result = await signIn();
      setUser(result.user);
      await loadPlans(result.user);
      navigate("/home");
    } catch (error) {
      setAuthError(
        error?.code === "auth/popup-closed-by-user"
          ? "Sign-in was cancelled. No account changes were made."
          : "Secure entry is unavailable right now. Emergency help and resources remain public.",
      );
    }
  }

  async function handleSignOut() {
    await signOut();
    setUser(null);
    setPlans([]);
    navigate("/");
  }

  async function generate() {
    const parsed = contextSchema.safeParse(context);
    if (!parsed.success) {
      setIntervention(null);
      return null;
    }
    setGenerating(true);
    try {
      const result = await requestIntervention(parsed.data, getIdentityToken);
      setIntervention(result);
      if (user) {
        const createdAt = new Date();
        const expiresAt = new Date(
          createdAt.getTime() + 30 * 24 * 60 * 60 * 1000,
        );
        saveSummary(user.uid, {
          id: window.crypto.randomUUID(),
          createdAt: createdAt.toISOString(),
          expiresAt: expiresAt.toISOString(),
          intent: parsed.data.intent,
          role: parsed.data.role,
          usedFallback: result.source === "reviewed-fallback",
          resourceIds: result.resourceIds,
        }).catch(() => {});
      }
      return result;
    } finally {
      setGenerating(false);
    }
  }

  async function handleSave() {
    if (!user || !intervention) {
      setSaveState("error");
      return;
    }
    setSaveState("saving");
    const now = new Date().toISOString();
    const record = {
      version: 2,
      id: window.crypto.randomUUID(),
      title: intervention.title,
      createdAt: now,
      updatedAt: now,
      context,
      intervention,
    };
    try {
      const saved = await savePlan(user.uid, record);
      setPlans((current) => [saved, ...current]);
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  async function handleDelete(planId) {
    if (!user) {
      return;
    }
    await deletePlan(user.uid, planId);
    setPlans((current) => current.filter((plan) => plan.id !== planId));
  }

  function activate(plan) {
    setContext({ ...EMPTY_CONTEXT, ...plan.context, dangerSignal: "none" });
    setIntervention(plan.intervention);
    navigate(`/activate/${plan.id}/active`);
  }

  const isPublicRoute =
    location.pathname === "/emergency" ||
    location.pathname === "/caregiver-safety" ||
    location.pathname.startsWith("/resources") ||
    location.pathname.startsWith("/settings");

  if (user === undefined) {
    return (
      <main className="boot-screen" id="main-content">
        <p role="status">Opening Steady Path…</p>
      </main>
    );
  }

  if (!user && !isPublicRoute) {
    return (
      <Routes>
        <Route
          path="*"
          element={<SignInScreen error={authError} onSignIn={handleSignIn} />}
        />
      </Routes>
    );
  }

  if (location.pathname === "/emergency") {
    return (
      <EmergencyScreen context={context} updateContext={updateContext} />
    );
  }

  if (location.pathname === "/caregiver-safety") {
    return <CaregiverSafetyScreen />;
  }

  return (
    <AppShell onSignOut={handleSignOut} user={user}>
      <Routes>
        <Route
          path="/"
          element={user ? <Navigate replace to="/home" /> : <SignInScreen onSignIn={handleSignIn} />}
        />
        <Route path="/home" element={<HomeScreen plans={plans} user={user} />} />
        <Route
          path="/plan/result"
          element={
            <ResultScreen
              context={context}
              intervention={intervention}
              onSave={handleSave}
              saveState={saveState}
            />
          }
        />
        <Route
          path="/plan/:step"
          element={
            <PlanJourney
              context={context}
              generating={generating}
              onGenerate={generate}
              updateContext={updateContext}
            />
          }
        />
        <Route
          path="/rehearse/result"
          element={
            <ResultScreen
              context={context}
              intervention={intervention}
              onSave={handleSave}
              saveState={saveState}
            />
          }
        />
        <Route
          path="/rehearse/:step"
          element={
            <PlanJourney
              context={context}
              generating={generating}
              onGenerate={generate}
              updateContext={updateContext}
            />
          }
        />
        <Route
          path="/help-now/result"
          element={
            <ResultScreen
              context={context}
              intervention={intervention}
              onSave={handleSave}
              saveState={saveState}
            />
          }
        />
        <Route
          path="/help-now/:step"
          element={
            <HelpJourney
              context={context}
              generating={generating}
              onGenerate={generate}
              updateContext={updateContext}
            />
          }
        />
        <Route
          path="/caregiver/result"
          element={
            <ResultScreen
              context={context}
              intervention={intervention}
              onSave={handleSave}
              saveState={saveState}
            />
          }
        />
        <Route
          path="/caregiver/:step"
          element={
            <CaregiverJourney
              context={context}
              generating={generating}
              onGenerate={generate}
              updateContext={updateContext}
            />
          }
        />
        <Route
          path="/activate/:planId"
          element={
            <ActivationRoute
              onActivate={activate}
              plans={plans}
              updateContext={updateContext}
            />
          }
        />
        <Route
          path="/activate/:planId/active"
          element={
            <ActivePlanRoute
              context={context}
              currentIntervention={intervention}
              plans={plans}
            />
          }
        />
        <Route
          path="/companion/:capability"
          element={
            <CompanionScreen context={context} intervention={intervention} />
          }
        />
        <Route
          path="/history"
          element={
            <HistoryScreen
              loading={plansLoading}
              onDelete={handleDelete}
              plans={plans}
            />
          }
        />
        <Route path="/resources" element={<ResourcesScreen />} />
        <Route
          path="/settings/:section?"
          element={<SettingsScreen onSignOut={handleSignOut} user={user} />}
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppShell>
  );
}
