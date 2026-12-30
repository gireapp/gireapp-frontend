"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, GraduationCap, Trophy, type LucideIcon } from "lucide-react";
import {
  MOOD_THEMES,
  type AcademicLevel,
  type ApiResponse,
} from "@gireapp/shared";
import { updateLearningPreferencesAction } from "@/features/settings/actions";
import { isTrackComingSoon } from "@/lib/tracks";
import { ComingSoonTag } from "@/components/shared/coming-soon-tag";
import {
  SETTINGS_LABEL_CLASSNAME,
  SettingsFormLayout,
  SettingsStatusPanel,
} from "@/features/settings/settings-form";

const initialState: ApiResponse = { success: false };

/**
 * Copy and accent colours are the onboarding track picker's own — this is the
 * same choice being shown back, so it should not describe itself differently.
 */
const TRACKS: {
  value: AcademicLevel;
  Icon: LucideIcon;
  label: string;
  description: string;
  hint: string;
  accent: string;
}[] = [
  {
    value: "SECONDARY",
    Icon: BookOpen,
    label: "Secondary",
    description: "For secondary school students",
    hint: "(SS1 - SS3)",
    accent: "border-indigo-800",
  },
  {
    value: "TERTIARY",
    Icon: GraduationCap,
    label: "Tertiary",
    description: "For tertiary institution students",
    hint: "Undergraduates and Postgraduates",
    accent: "border-coral-500",
  },
  {
    value: "PROFESSIONAL",
    Icon: Trophy,
    label: "Professional",
    description: "For industry professionals",
    hint: "Career Advancement Track",
    accent: "border-green-500",
  },
];

const MOOD_LABELS: Record<(typeof MOOD_THEMES)[number], string> = {
  calm: "🧘 Calm",
  focused: "🎯 Focused",
  energized: "⚡ Energized",
  relaxed: "🌿 Relaxed",
};

const CHIP_CLASSNAME =
  "rounded-[10px] border px-4 py-2 font-sans text-[12px] transition-colors md:text-[16px]";

const VALUE_CLASSNAME =
  "pl-3 font-sans text-[14px] text-indigo-950 md:text-[16px]";

function Chip({
  isSelected,
  onSelect,
  children,
}: {
  isSelected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`${CHIP_CLASSNAME} ${
        isSelected
          ? "border-indigo-800 bg-indigo-100 text-indigo-950"
          : "border-indigo-200 text-indigo-800 hover:bg-indigo-100"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Track and department are shown but not editable: they decide which courses a
 * learner can open, so only support can change them. The API refuses a change
 * too. Study mood stays the learner's own to set.
 */
export function LearningPreferencesForm({
  academicLevel,
  department,
  moodTheme,
}: {
  academicLevel: AcademicLevel | null;
  department: string | null;
  moodTheme: string | null;
}) {
  const [state, formAction, isPending] = useActionState(
    updateLearningPreferencesAction,
    initialState,
  );
  const router = useRouter();
  const [mood, setMood] = useState(moodTheme ?? "calm");

  const track = TRACKS.find(({ value }) => value === academicLevel);

  useEffect(() => {
    if (state.success) router.refresh();
  }, [state.success, router]);

  const errorMessage = state.success
    ? null
    : (state.errors?.academicLevel?.[0] ??
      state.errors?.department?.[0] ??
      state.error ??
      null);

  const panel = state.success ? (
    <SettingsStatusPanel
      variant="success"
      message="Preferences saved!"
      detail="Your study mood has been updated."
    />
  ) : errorMessage ? (
    <SettingsStatusPanel variant="error" message={errorMessage} />
  ) : (
    <SettingsStatusPanel
      variant="info"
      message="Your track and department decide which courses you are shown, so only our support team can change them. You can change your study mood at any time."
    />
  );

  return (
    <SettingsFormLayout
      action={formAction}
      panel={panel}
      isPending={isPending}
      isDisabled={isPending || !track || !department}
    >
      <input type="hidden" name="academicLevel" value={academicLevel ?? ""} />
      <input type="hidden" name="department" value={department ?? ""} />
      <input type="hidden" name="moodTheme" value={mood} />

      <div className="flex flex-col gap-4">
        <h2 className={SETTINGS_LABEL_CLASSNAME}>Learning Track</h2>
        {track ? (
          <div
            className={`flex items-center gap-4 rounded-lg border bg-indigo-100 p-4 ${track.accent}`}
          >
            <track.Icon
              className="h-8 w-8 shrink-0 text-indigo-800"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <div className="flex flex-col">
              <span className="flex items-center gap-2">
                <span className="font-heading text-[16px] font-bold text-indigo-950">
                  {track.label}
                </span>
                {isTrackComingSoon(track.value) && <ComingSoonTag />}
              </span>
              <span className="font-sans text-[14px] text-indigo-950">
                {track.description}
              </span>
              <span className="font-sans text-[12px] text-indigo-500">
                {track.hint}
              </span>
            </div>
          </div>
        ) : (
          <p className={VALUE_CLASSNAME}>Not set</p>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <h2 className={SETTINGS_LABEL_CLASSNAME}>Department</h2>
        <p className={VALUE_CLASSNAME}>{department ?? "Not set"}</p>
        <p className="pl-3 font-sans text-[12px] text-indigo-950 md:text-[16px]">
          Registered with the wrong track or department?{" "}
          <Link
            href="/dashboard/support"
            className="font-bold text-indigo-800 underline"
          >
            Contact support
          </Link>
        </p>
      </div>

      <fieldset className="flex flex-col gap-4">
        <legend className={SETTINGS_LABEL_CLASSNAME}>Study Mood</legend>
        <div className="flex flex-wrap gap-3">
          {MOOD_THEMES.map((option) => (
            <Chip
              key={option}
              isSelected={mood === option}
              onSelect={() => setMood(option)}
            >
              {MOOD_LABELS[option]}
            </Chip>
          ))}
        </div>
      </fieldset>
    </SettingsFormLayout>
  );
}
