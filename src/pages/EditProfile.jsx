
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Camera, Trash2 } from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

const skillLevels = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];

function getAvatarStoragePath(url, userId) {
  if (!url) return null;

  const marker = "/storage/v1/object/public/avatars/";
  const markerIndex = url.indexOf(marker);

  if (markerIndex === -1) return null;

  const path = decodeURIComponent(
    url.substring(markerIndex + marker.length).split("?")[0],
  );

  if (!path.startsWith(`${userId}/`)) return null;

  return path;
}

export default function EditProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [institutions, setInstitutions] = useState([]);
  const [games, setGames] = useState([]);

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [bio, setBio] = useState("");
  const [department, setDepartment] = useState("");
  const [academicLevel, setAcademicLevel] = useState("");

  const [avatarUrl, setAvatarUrl] = useState("");
  const [originalAvatarUrl, setOriginalAvatarUrl] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");

  const [selectedGames, setSelectedGames] = useState([]);
  const [skillLevelsByGame, setSkillLevelsByGame] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [shouldScrollToError, setShouldScrollToError] = useState(false);

  // Load existing profile, institutions and games.
  useEffect(() => {
    let active = true;

    async function fetchProfileData() {
      if (!user) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const [institutionsResult, gamesResult, profileResult] =
          await Promise.all([
            supabase
              .from("institutions")
              .select("id, name, institution_type, state")
              .eq("is_active", true)
              .order("name"),

            supabase
              .from("games")
              .select("id, name, genre, platform")
              .eq("is_active", true)
              .order("name"),

            supabase
              .from("profiles")
              .select(`
                display_name,
                username,
                institution_id,
                bio,
                department,
                academic_level,
                avatar_url,
                player_games(
                  game_id,
                  skill_level
                )
              `)
              .eq("id", user.id)
              .single(),
          ]);

        if (
          institutionsResult.error ||
          gamesResult.error ||
          profileResult.error
        ) {
          throw (
            institutionsResult.error ||
            gamesResult.error ||
            profileResult.error
          );
        }

        if (!active) return;

        setInstitutions(institutionsResult.data || []);
        setGames(gamesResult.data || []);

        const profile = profileResult.data;

        setDisplayName(profile.display_name || "");
        setUsername(profile.username || "");
        setInstitutionId(profile.institution_id || "");
        setBio(profile.bio || "");
        setDepartment(profile.department || "");
        setAcademicLevel(profile.academic_level || "");

        setAvatarUrl(profile.avatar_url || "");
        setOriginalAvatarUrl(profile.avatar_url || "");
        setAvatarPreview(profile.avatar_url || "");

        const existingGames = profile.player_games || [];

        setSelectedGames(existingGames.map((game) => game.game_id));

        const existingLevels = {};

        existingGames.forEach((game) => {
          if (game.skill_level) {
            existingLevels[game.game_id] = game.skill_level;
          }
        });

        setSkillLevelsByGame(existingLevels);
      } catch (err) {
        console.error("Edit profile loading error:", err);

        if (active) {
          setError(
            "Unable to load your profile. Please refresh and try again.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchProfileData();

    return () => {
      active = false;
    };
  }, [user]);

  // Generate a temporary image preview.
  useEffect(() => {
    if (!avatarFile) return;

    const imageUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(imageUrl);

    return () => URL.revokeObjectURL(imageUrl);
  }, [avatarFile]);

  // Scroll to the first invalid field after React renders its error.
  useEffect(() => {
    if (!shouldScrollToError) return;

    const firstErrorField = document.querySelector(
      '[data-error="true"]',
    );

    firstErrorField?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    setShouldScrollToError(false);
  }, [fieldErrors, shouldScrollToError]);

  // Clear an individual field error.
  function clearFieldError(field) {
    setFieldErrors((current) => {
      if (!current[field]) return current;

      const updated = { ...current };
      delete updated[field];

      return updated;
    });
  }

  function toggleGame(gameId) {
    const isSelected = selectedGames.includes(gameId);

    if (isSelected) {
      setSelectedGames((current) =>
        current.filter((id) => id !== gameId),
      );

      setSkillLevelsByGame((current) => {
        const updated = { ...current };
        delete updated[gameId];
        return updated;
      });

      clearFieldError(`skill-${gameId}`);
    } else {
      setSelectedGames((current) => [...current, gameId]);
    }

    clearFieldError("games");
  }

  function handleSkillLevelChange(gameId, level) {
    setSkillLevelsByGame((current) => ({
      ...current,
      [gameId]: level,
    }));

    clearFieldError(`skill-${gameId}`);
  }

  // Validate selected profile picture.
  function handleAvatarChange(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setFieldErrors((current) => ({
        ...current,
        avatar: "Please choose a JPG, PNG or WebP image.",
      }));

      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setFieldErrors((current) => ({
        ...current,
        avatar: "Your profile picture must not exceed 2 MB.",
      }));

      e.target.value = "";
      return;
    }

    setAvatarFile(file);
    setAvatarUrl(originalAvatarUrl);
    clearFieldError("avatar");

    setError("");
    setSuccess("");
  }

  function handleRemoveAvatar() {
    setAvatarFile(null);
    setAvatarUrl("");
    setAvatarPreview("");

    setFieldErrors((current) => ({
      ...current,
      avatar: "Please upload a profile picture.",
    }));

    const input = document.getElementById("avatar");

    if (input) input.value = "";
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const cleanDisplayName = displayName.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanDepartment = department.trim();

    // Validate all required fields together.
    const errors = {};

    if (!cleanDisplayName) {
      errors.displayName = "Please enter your display name.";
    }

    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      errors.username =
        "Username must be 3–24 characters using letters, numbers or underscores.";
    }

    if (!institutionId) {
      errors.institutionId = "Please select your institution.";
    }

    if (!cleanDepartment) {
      errors.department = "Please enter your department.";
    }

    if (!academicLevel) {
      errors.academicLevel = "Please select your academic level.";
    }

    if (!avatarFile && !avatarUrl) {
      errors.avatar = "Please upload a profile picture.";
    }

    if (selectedGames.length === 0) {
      errors.games = "Please select at least one game.";
    }

    selectedGames.forEach((gameId) => {
      if (!skillLevelsByGame[gameId]) {
        errors[`skill-${gameId}`] = "Please select your skill level.";
      }
    });

    setFieldErrors(errors);

    // Wait for React to render errors, then scroll to the first one.
    if (Object.keys(errors).length > 0) {
      setShouldScrollToError(true);
      return;
    }

    setShouldScrollToError(false);

    if (!user) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    setSaving(true);

    let uploadedAvatarPath = null;
    let profileSaved = false;

    try {
      // 1. Upload a new picture if selected.
      let updatedAvatarUrl = avatarUrl;

      if (avatarFile) {
        const extensions = {
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/webp": "webp",
        };

        const extension = extensions[avatarFile.type];

        uploadedAvatarPath = `${user.id}/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(uploadedAvatarPath, avatarFile, {
            contentType: avatarFile.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from("avatars")
          .getPublicUrl(uploadedAvatarPath);

        updatedAvatarUrl = data.publicUrl;
      }

      // 2. Update the student's profile.
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          display_name: cleanDisplayName,
          username: cleanUsername,
          institution_id: institutionId,
          bio: bio.trim(),
          department: cleanDepartment,
          academic_level: academicLevel,
          avatar_url: updatedAvatarUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      profileSaved = true;

      // 3. Replace previous game selections.
      const { error: deleteError } = await supabase
        .from("player_games")
        .delete()
        .eq("player_id", user.id);

      if (deleteError) throw deleteError;

      // 4. Save updated games and skill levels.
      const gameRecords = selectedGames.map((gameId) => ({
        player_id: user.id,
        game_id: gameId,
        skill_level: skillLevelsByGame[gameId],
      }));

      const { error: gamesError } = await supabase
        .from("player_games")
        .insert(gameRecords);

      if (gamesError) throw gamesError;

      // 5. Remove the previous avatar only after saving succeeds.
      const avatarChanged =
        originalAvatarUrl && originalAvatarUrl !== updatedAvatarUrl;

      if (avatarChanged) {
        const oldAvatarPath = getAvatarStoragePath(
          originalAvatarUrl,
          user.id,
        );

        if (oldAvatarPath) {
          const { error: removeError } = await supabase.storage
            .from("avatars")
            .remove([oldAvatarPath]);

          if (removeError) {
            console.error(
              "Unable to remove previous avatar:",
              removeError,
            );
          }
        }
      }

      setAvatarUrl(updatedAvatarUrl);
      setOriginalAvatarUrl(updatedAvatarUrl);

      setSuccess("Your profile has been updated successfully.");

      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Edit profile error:", err);

      // Remove a newly uploaded picture only if the profile
      // was not updated to reference it.
      if (uploadedAvatarPath && !profileSaved) {
        await supabase.storage
          .from("avatars")
          .remove([uploadedAvatarPath]);
      }

      if (err.code === "23505") {
        setFieldErrors((current) => ({
          ...current,
          username:
            "That username is already taken. Please choose another.",
        }));

        setShouldScrollToError(true);
      } else {
        setError(
          err.message ||
            "Unable to update your profile. Please try again.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  const inputClass = (hasError) =>
    `w-full rounded-lg border ${
      hasError ? "border-red-500" : "border-[#253451]"
    } bg-[#080f20] px-4 py-3 text-white outline-none focus:border-violet-500`;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080f20]">
        <p className="text-slate-400">Loading your profile...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080f20] px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="mb-8 flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to dashboard
        </button>

        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-violet-400">
            Campus Gamers Hub
          </p>

          <h1 className="mt-3 text-3xl font-bold text-white">
            Edit your player profile
          </h1>

          <p className="mt-2 text-slate-400">
            Update your identity and gaming information.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-7 rounded-2xl border border-[#253451] bg-[#101a30] p-6 sm:p-8"
        >
          {/* Profile picture */}
          <div data-error={fieldErrors.avatar ? "true" : undefined}>
            <label className="mb-3 block text-sm font-medium text-slate-300">
              Profile picture <span className="text-red-400">*</span>
            </label>

            <div className="flex flex-wrap items-center gap-5">
              <div
                className={`h-20 w-20 overflow-hidden rounded-full border-2 ${
                  fieldErrors.avatar
                    ? "border-red-500"
                    : "border-violet-500"
                } bg-[#080f20]`}
              >
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-violet-400">
                    {displayName.charAt(0).toUpperCase() || "?"}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="avatar"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/10 px-4 py-2 text-sm font-medium text-violet-300 transition hover:bg-violet-500/20"
                >
                  <Camera size={16} />
                  Choose profile picture
                </label>

                <input
                  id="avatar"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />

                {avatarPreview && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-400 transition hover:bg-red-500/10"
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                )}
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              JPG, PNG or WebP. Maximum 2 MB.
            </p>

            {fieldErrors.avatar && (
              <p className="mt-2 text-sm text-red-400">
                {fieldErrors.avatar}
              </p>
            )}
          </div>

          {/* Display name */}
          <div data-error={fieldErrors.displayName ? "true" : undefined}>
            <label
              htmlFor="displayName"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              Display name <span className="text-red-400">*</span>
            </label>

            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                clearFieldError("displayName");
              }}
              maxLength={50}
              placeholder="Your display name"
              className={inputClass(fieldErrors.displayName)}
            />

            {fieldErrors.displayName && (
              <p className="mt-2 text-sm text-red-400">
                {fieldErrors.displayName}
              </p>
            )}
          </div>

          {/* Username */}
          <div data-error={fieldErrors.username ? "true" : undefined}>
            <label
              htmlFor="username"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              Username <span className="text-red-400">*</span>
            </label>

            <div
              className={`flex items-center rounded-lg border ${
                fieldErrors.username
                  ? "border-red-500"
                  : "border-[#253451]"
              } bg-[#080f20] focus-within:border-violet-500`}
            >
              <span className="pl-4 text-slate-500">@</span>

              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.toLowerCase());
                  clearFieldError("username");
                }}
                minLength={3}
                maxLength={24}
                placeholder="your_username"
                className="w-full bg-transparent px-2 py-3 text-white outline-none"
              />
            </div>

            <p className="mt-2 text-xs text-slate-500">
              3–24 characters. Use letters, numbers and underscores.
            </p>

            {fieldErrors.username && (
              <p className="mt-2 text-sm text-red-400">
                {fieldErrors.username}
              </p>
            )}
          </div>

          {/* Institution */}
          <div
            data-error={
              fieldErrors.institutionId ? "true" : undefined
            }
          >
            <label
              htmlFor="institution"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              Your institution <span className="text-red-400">*</span>
            </label>

            <select
              id="institution"
              value={institutionId}
              onChange={(e) => {
                setInstitutionId(e.target.value);
                clearFieldError("institutionId");
              }}
              className={inputClass(fieldErrors.institutionId)}
            >
              <option value="">Select your institution</option>

              {institutions.map((institution) => (
                <option key={institution.id} value={institution.id}>
                  {institution.name} ({institution.institution_type})
                </option>
              ))}
            </select>

            {fieldErrors.institutionId && (
              <p className="mt-2 text-sm text-red-400">
                {fieldErrors.institutionId}
              </p>
            )}
          </div>

          {/* Department */}
          <div data-error={fieldErrors.department ? "true" : undefined}>
            <label
              htmlFor="department"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              Department <span className="text-red-400">*</span>
            </label>

            <input
              id="department"
              type="text"
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                clearFieldError("department");
              }}
              maxLength={100}
              placeholder="e.g. Computer Science"
              className={inputClass(fieldErrors.department)}
            />

            {fieldErrors.department && (
              <p className="mt-2 text-sm text-red-400">
                {fieldErrors.department}
              </p>
            )}
          </div>

          {/* Academic level */}
          <div
            data-error={
              fieldErrors.academicLevel ? "true" : undefined
            }
          >
            <label
              htmlFor="academicLevel"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              Academic level <span className="text-red-400">*</span>
            </label>

            <select
              id="academicLevel"
              value={academicLevel}
              onChange={(e) => {
                setAcademicLevel(e.target.value);
                clearFieldError("academicLevel");
              }}
              className={inputClass(fieldErrors.academicLevel)}
            >
              <option value="">Select your academic level</option>

              {["100", "200", "300", "400", "500", "600"].map(
                (level) => (
                  <option key={level} value={`${level} Level`}>
                    {level} Level
                  </option>
                ),
              )}

              <option value="Postgraduate">Postgraduate</option>
              <option value="Other">Other</option>
            </select>

            {fieldErrors.academicLevel && (
              <p className="mt-2 text-sm text-red-400">
                {fieldErrors.academicLevel}
              </p>
            )}
          </div>

          {/* Bio */}
          <div>
            <label
              htmlFor="bio"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              About you
            </label>

            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={300}
              rows={4}
              placeholder="Tell other gamers a little about yourself..."
              className="w-full resize-none rounded-lg border border-[#253451] bg-[#080f20] px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-violet-500"
            />

            <p className="mt-1 text-right text-xs text-slate-500">
              {bio.length}/300
            </p>
          </div>

          {/* Games and skill levels */}
          <div data-error={fieldErrors.games ? "true" : undefined}>
            <div className="mb-3">
              <h2 className="text-lg font-semibold text-white">
                Games you play <span className="text-red-400">*</span>
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Select your games and choose your skill level in each one.
              </p>
            </div>

            <div className="space-y-3">
              {games.map((game) => {
                const selected = selectedGames.includes(game.id);
                const skillError = fieldErrors[`skill-${game.id}`];

                return (
                  <div
                    key={game.id}
                    data-error={skillError ? "true" : undefined}
                    className={`rounded-lg border p-3 transition ${
                      selected
                        ? "border-violet-500 bg-violet-500/10"
                        : "border-[#253451] bg-[#080f20]"
                    }`}
                  >
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleGame(game.id)}
                        className="h-4 w-4 accent-violet-500"
                      />

                      <span className="text-sm font-medium text-slate-200">
                        {game.name}
                      </span>
                    </label>

                    {selected && (
                      <div className="mt-4 border-t border-[#253451] pt-3">
                        <label
                          htmlFor={`skill-${game.id}`}
                          className="mb-2 block text-xs font-medium text-slate-400"
                        >
                          Your skill level
                        </label>

                        <select
                          id={`skill-${game.id}`}
                          value={skillLevelsByGame[game.id] || ""}
                          onChange={(e) =>
                            handleSkillLevelChange(
                              game.id,
                              e.target.value,
                            )
                          }
                          className={inputClass(skillError)}
                        >
                          <option value="">Choose your level</option>

                          {skillLevels.map((level) => (
                            <option
                              key={level.value}
                              value={level.value}
                            >
                              {level.label}
                            </option>
                          ))}
                        </select>

                        {skillError && (
                          <p className="mt-2 text-sm text-red-400">
                            {skillError}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {fieldErrors.games && (
              <p className="mt-2 text-sm text-red-400">
                {fieldErrors.games}
              </p>
            )}

            <p className="mt-3 text-xs text-slate-500">
              {selectedGames.length} game(s) selected ·{" "}
              {
                selectedGames.filter(
                  (id) => skillLevelsByGame[id],
                ).length
              }{" "}
              skill level(s) selected
            </p>
          </div>

          {/* General server error */}
          {error && (
            <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-400">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 py-3 font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save size={18} />
            {saving ? "Saving changes..." : "Save profile changes"}
          </button>
        </form>
      </div>
    </main>
  );
}
