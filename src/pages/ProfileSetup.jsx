
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { UserRound } from "lucide-react";

const skillLevels = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];

const academicLevels = [
  "100 Level",
  "200 Level",
  "300 Level",
  "400 Level",
  "500 Level",
  "600 Level",
  "Postgraduate",
];

export default function ProfileSetup() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [institutions, setInstitutions] = useState([]);
  const [games, setGames] = useState([]);

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [department, setDepartment] = useState("");
  const [academicLevel, setAcademicLevel] = useState("");
  const [bio, setBio] = useState("");

  const [selectedGames, setSelectedGames] = useState([]);
  const [skillLevelsByGame, setSkillLevelsByGame] = useState({});

  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load the existing profile and available setup options.
  useEffect(() => {
    let active = true;

    async function fetchSetupData() {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const [
          institutionsResult,
          gamesResult,
          profileResult,
        ] = await Promise.all([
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
              department,
              academic_level,
              bio,
              avatar_url,
              player_games(
                game_id,
                skill_level
              )
            `)
            .eq("id", user.id)
            .single(),
        ]);

        if (!active) return;

        if (
          institutionsResult.error ||
          gamesResult.error ||
          profileResult.error
        ) {
          throw new Error("Unable to load your profile setup. Please refresh.");
        }

        setInstitutions(institutionsResult.data || []);
        setGames(gamesResult.data || []);

        const profile = profileResult.data;

        setDisplayName(profile.display_name || "");
        setUsername(profile.username || "");
        setInstitutionId(profile.institution_id || "");
        setDepartment(profile.department || "");
        setAcademicLevel(profile.academic_level || "");
        setBio(profile.bio || "");
        setAvatarUrl(profile.avatar_url || "");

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
        if (active) {
          setError(err.message || "Unable to load your profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchSetupData();

    return () => {
      active = false;
    };
  }, [user]);

  // Create and clean up the local image preview.
  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview(avatarUrl);
      return;
    }

    const previewUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [avatarFile, avatarUrl]);

  function clearFieldError(field) {
    setFieldErrors((current) => {
      if (!current[field]) return current;

      const updated = { ...current };
      delete updated[field];
      return updated;
    });
  }

  function handleAvatarChange(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setFieldErrors((current) => ({
        ...current,
        avatar: "Please select a JPG, PNG or WebP image.",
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
    clearFieldError("avatar");
    setError("");
  }

  function toggleGame(gameId) {
    setSelectedGames((current) => {
      if (current.includes(gameId)) {
        setSkillLevelsByGame((levels) => {
          const updated = { ...levels };
          delete updated[gameId];
          return updated;
        });

        clearFieldError(`skill-${gameId}`);

        return current.filter((id) => id !== gameId);
      }

      return [...current, gameId];
    });

    clearFieldError("games");
  }

  function handleSkillLevelChange(gameId, level) {
    setSkillLevelsByGame((current) => ({
      ...current,
      [gameId]: level,
    }));

    clearFieldError(`skill-${gameId}`);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const cleanUsername = username.trim().toLowerCase();

    // Validate every required field before saving.
    const errors = {};

    if (!avatarFile && !avatarUrl) {
      errors.avatar = "Please upload your profile picture.";
    }

    if (!displayName.trim()) {
      errors.displayName = "Please enter your display name.";
    }

    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      errors.username =
        "Username must be 3–24 characters using letters, numbers or underscores.";
    }

    if (!institutionId) {
      errors.institutionId = "Please select your institution.";
    }

    if (!department.trim()) {
      errors.department = "Please enter your department.";
    }

    if (!academicLevel) {
      errors.academicLevel = "Please select your academic level.";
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

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);

    let uploadedAvatarPath = null;
    let profileSaved = false;

    try {
      let finalAvatarUrl = avatarUrl;

      // 1. Upload a new profile picture if selected.
      if (avatarFile) {
        const fileExtensions = {
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/webp": "webp",
        };

        const extension = fileExtensions[avatarFile.type];
        const filePath = `${user.id}/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(filePath, avatarFile, {
            contentType: avatarFile.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;

        uploadedAvatarPath = filePath;

        const { data: publicUrlData } = supabase.storage
          .from("avatars")
          .getPublicUrl(filePath);

        finalAvatarUrl = publicUrlData.publicUrl;
      }

      // 2. Save profile details.
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim(),
          username: cleanUsername,
          institution_id: institutionId,
          department: department.trim(),
          academic_level: academicLevel,
          bio: bio.trim(),
          avatar_url: finalAvatarUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      profileSaved = true;
      setAvatarUrl(finalAvatarUrl);

      // 3. Remove previous game selections.
      const { error: deleteError } = await supabase
        .from("player_games")
        .delete()
        .eq("player_id", user.id);

      if (deleteError) throw deleteError;

      // 4. Save selected games and skill levels.
      const gameRecords = selectedGames.map((gameId) => ({
        player_id: user.id,
        game_id: gameId,
        skill_level: skillLevelsByGame[gameId],
      }));

      const { error: gamesError } = await supabase
        .from("player_games")
        .insert(gameRecords);

      if (gamesError) throw gamesError;

      // 5. Mark onboarding as complete.
      const { error: completionError } = await supabase
        .from("profiles")
        .update({
          onboarding_completed: true,
        })
        .eq("id", user.id);

      if (completionError) throw completionError;

      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Profile setup error:", err);

      // Only remove the uploaded picture if the profile
      // was not successfully updated to use it.
      if (uploadedAvatarPath && !profileSaved) {
        await supabase.storage
          .from("avatars")
          .remove([uploadedAvatarPath]);
      }

      if (err.code === "23505") {
        setFieldErrors((current) => ({
          ...current,
          username: "That username is already taken. Please choose another.",
        }));
      } else {
        setError(err.message || "Unable to save your profile.");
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
        <p className="text-slate-400">Loading profile setup...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080f20] px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-violet-400">
            Campus Gamers Hub
          </p>

          <h1 className="mt-3 text-3xl font-bold text-white">
            Set up your player profile
          </h1>

          <p className="mt-2 text-slate-400">
            Create your identity and show the community what you play.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-7 rounded-2xl border border-[#253451] bg-[#101a30] p-6 sm:p-8"
        >
          {/* Profile picture */}
          <div>
            <h2 className="mb-2 text-lg font-semibold text-white">
              Profile picture <span className="text-red-400">*</span>
            </h2>

            <p className="mb-4 text-sm text-slate-400">
              Upload a picture so other players can recognise you. This is required.
            </p>

            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className={`h-28 w-28 shrink-0 overflow-hidden rounded-full border-2 ${
                fieldErrors.avatar ? "border-red-500" : "border-violet-500/50"
              } bg-[#080f20]`}>
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-600">
                    <UserRound size={42} />
                  </div>
                )}
              </div>

              <div className="flex-1">
                <label
                  htmlFor="avatar"
                  className="inline-flex cursor-pointer items-center rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                >
                  {avatarPreview ? "Change picture" : "Upload picture"}
                </label>

                <input
                  id="avatar"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />

                <p className="mt-2 text-xs text-slate-500">
                  JPG, PNG or WebP. Maximum size: 2 MB.
                </p>

                {avatarPreview && (
                  <p className="mt-2 text-xs font-medium text-emerald-400">
                    Profile picture selected
                  </p>
                )}

                {fieldErrors.avatar && (
                  <p className="mt-2 text-sm text-red-400">
                    {fieldErrors.avatar}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Display name */}
          <div>
            <label htmlFor="displayName" className="mb-2 block text-sm font-medium text-slate-300">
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
              <p className="mt-2 text-sm text-red-400">{fieldErrors.displayName}</p>
            )}
          </div>

          {/* Username */}
          <div>
            <label htmlFor="username" className="mb-2 block text-sm font-medium text-slate-300">
              Username <span className="text-red-400">*</span>
            </label>

            <div className={`flex items-center rounded-lg border ${
              fieldErrors.username ? "border-red-500" : "border-[#253451]"
            } bg-[#080f20] focus-within:border-violet-500`}>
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
              <p className="mt-2 text-sm text-red-400">{fieldErrors.username}</p>
            )}
          </div>

          {/* Institution */}
          <div>
            <label htmlFor="institution" className="mb-2 block text-sm font-medium text-slate-300">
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
              <p className="mt-2 text-sm text-red-400">{fieldErrors.institutionId}</p>
            )}

            <p className="mt-2 text-xs text-slate-500">
              Don't see your institution? We'll add an institution request feature.
            </p>
          </div>

          {/* Department */}
          <div>
            <label htmlFor="department" className="mb-2 block text-sm font-medium text-slate-300">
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
              <p className="mt-2 text-sm text-red-400">{fieldErrors.department}</p>
            )}
          </div>

          {/* Academic level */}
          <div>
            <label htmlFor="academicLevel" className="mb-2 block text-sm font-medium text-slate-300">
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

              {academicLevels.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>

            {fieldErrors.academicLevel && (
              <p className="mt-2 text-sm text-red-400">{fieldErrors.academicLevel}</p>
            )}
          </div>

          {/* Bio */}
          <div>
            <label htmlFor="bio" className="mb-2 block text-sm font-medium text-slate-300">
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
          <div>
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

                return (
                  <div
                    key={game.id}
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
                            handleSkillLevelChange(game.id, e.target.value)
                          }
                          className={inputClass(fieldErrors[`skill-${game.id}`])}
                        >
                          <option value="">Choose your level</option>

                          {skillLevels.map((level) => (
                            <option key={level.value} value={level.value}>
                              {level.label}
                            </option>
                          ))}
                        </select>

                        {fieldErrors[`skill-${game.id}`] && (
                          <p className="mt-2 text-sm text-red-400">
                            {fieldErrors[`skill-${game.id}`]}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {fieldErrors.games && (
              <p className="mt-2 text-sm text-red-400">{fieldErrors.games}</p>
            )}

            <p className="mt-3 text-xs text-slate-500">
              {selectedGames.length} game(s) selected ·{" "}
              {selectedGames.filter((id) => skillLevelsByGame[id]).length} skill level(s) selected
            </p>
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || !user}
            className="w-full rounded-lg bg-violet-600 py-3 font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving profile..." : "Complete profile setup"}
          </button>
        </form>
      </div>
    </main>
  );
}
