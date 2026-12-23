import React from 'react';
import { HeroClassId } from '../game/types';

import imgSpawnSpiderlings from '../assets/images/skill_spawn_spiderlings_1797922849728.jpg';
import imgSpinWeb from '../assets/images/skill_spin_web_1797922849368.jpg';
import imgIncapacitatingBite from '../assets/images/skill_incapacitating_bite_1797922848859.jpg';
import imgInsatiableHunger from '../assets/images/skill_insatiable_hunger_1797922851012.jpg';
import imgAvalanche from '../assets/images/skill_avalanche_1797922873578.jpg';
import imgToss from '../assets/images/skill_toss_1797922872142.jpg';
import imgCraggyExterior from '../assets/images/skill_craggy_exterior_1797922874385.jpg';
import imgGrow from '../assets/images/skill_grow_1797922873119.jpg';
import imgShadowrazeNear from '../assets/images/skill_shadowraze_near_1797922895304.jpg';
import imgShadowrazeMedium from '../assets/images/skill_shadowraze_medium_1797922932246.jpg';
import imgShadowrazeFar from '../assets/images/skill_shadowraze_far_1797922930674.jpg';
import imgNecromastery from '../assets/images/skill_necromastery_1797922896364.jpg';
import imgPresenceDarkLord from '../assets/images/skill_presence_dark_lord_1797922896798.jpg';
import imgRequiemOfSouls from '../assets/images/skill_requiem_of_souls_1797922897661.jpg';
import imgReapersScythe from '../assets/images/skill_reapers_scythe_1797922953878.jpg';
import imgBallLightning from '../assets/images/skill_ball_lightning_1797922952123.jpg';
import imgFireRemnant from '../assets/images/skill_fire_remnant_1797922954680.jpg';
import imgMulticast from '../assets/images/skill_multicast_1797922955105.jpg';
import imgPhantasm from '../assets/images/skill_phantasm_1797922968884.jpg';
import imgSongOfSiren from '../assets/images/skill_song_of_siren_1797922969150.jpg';
import imgTempestDouble from '../assets/images/skill_tempest_double_1797922968282.jpg';
import imgWrathOfNature from '../assets/images/skill_wrath_of_nature_1797922967891.jpg';
import imgHammer from '../assets/images/skill_hammer_1797923245199.jpg';
import imgAegis from '../assets/images/skill_aegis_1797923245186.jpg';
import imgCharge from '../assets/images/skill_charge_1797923246523.jpg';
import imgWrath from '../assets/images/skill_wrath_1797923245616.jpg';
import imgWhirlwind from '../assets/images/skill_whirlwind_clean_1797923466806.jpg';
import imgBloodroar from '../assets/images/skill_bloodroar_1797923247867.jpg';
import imgCleaveSlam from '../assets/images/skill_cleave_slam_1797923247757.jpg';
import imgEarthquake from '../assets/images/skill_earthquake_1797923249114.jpg';
import imgEarthStomp from '../assets/images/skill_earth_stomp_1797923249081.jpg';
import imgObsidianShell from '../assets/images/skill_obsidian_shell_1797923248240.jpg';
import imgRockFissure from '../assets/images/skill_rock_fissure_1797923266529.jpg';
import imgTitanRift from '../assets/images/skill_titan_rift_1797923266339.jpg';
import imgShuriken from '../assets/images/skill_shuriken_1797923268783.jpg';
import imgShadowstep from '../assets/images/skill_shadowstep_1797923266649.jpg';
import imgMark from '../assets/images/skill_mark_1797923267182.jpg';
import imgBladestorm from '../assets/images/skill_bladestorm_1797923290279.jpg';
import imgVolley from '../assets/images/skill_volley_1797923266774.jpg';
import imgSnare from '../assets/images/skill_snare_1797923268158.jpg';
import imgWindFocus from '../assets/images/skill_wind_focus_1797923267053.jpg';
import imgStorm from '../assets/images/skill_storm_1797923302651.jpg';
import imgPoisonSpit from '../assets/images/skill_poison_spit_1797923325438.jpg';
import imgCorrosiveSpray from '../assets/images/skill_corrosive_spray_1797923323914.jpg';
import imgViperReflex from '../assets/images/skill_viper_reflex_1797923324303.jpg';
import imgToxicNova from '../assets/images/skill_toxic_nova_1797923323647.jpg';
import imgFrost from '../assets/images/skill_frost_1797923325649.jpg';
import imgChain from '../assets/images/skill_chain_1797923325243.jpg';
import imgArcaneSurge from '../assets/images/skill_arcane_surge_1797923325928.jpg';
import imgMeteor from '../assets/images/skill_meteor_1797923326061.jpg';
import imgLaser from '../assets/images/skill_laser_1797923326365.jpg';
import imgMissile from '../assets/images/skill_missile_1797923328513.jpg';
import imgMarch from '../assets/images/skill_march_1797923388388.jpg';
import imgRearm from '../assets/images/skill_rearm_1797923387635.jpg';
import imgTimeRift from '../assets/images/skill_time_rift_1797923388320.jpg';
import imgTemporalLock from '../assets/images/skill_temporal_lock_1797923389120.jpg';
import imgChronosSurge from '../assets/images/skill_chronos_surge_1797923388679.jpg';
import imgStasisCollapse from '../assets/images/skill_stasis_collapse_1797923389078.jpg';
import imgChaosBolt from '../assets/images/skill_chaos_bolt_1797923389816.jpg';
import imgRealityRift from '../assets/images/skill_reality_rift_clean_1797923466633.jpg';
import imgChaosStrike from '../assets/images/skill_chaos_strike_1797923390355.jpg';
import imgMirrorImage from '../assets/images/skill_mirror_image_1797923389466.jpg';
import imgEnsnare from '../assets/images/skill_ensnare_1797923425439.jpg';
import imgRipTide from '../assets/images/skill_rip_tide_1797923426582.jpg';
import imgSprout from '../assets/images/skill_sprout_1797923426022.jpg';
import imgFurionTp from '../assets/images/skill_furion_tp_1797923427073.jpg';
import imgNaturesCall from '../assets/images/skill_natures_call_1797923428525.jpg';
import imgStaticRemnant from '../assets/images/skill_static_remnant_1797923428329.jpg';
import imgElectricVortex from '../assets/images/skill_electric_vortex_1797923429723.jpg';
import imgOverload from '../assets/images/skill_overload_1797923427821.jpg';
import imgSearingChains from '../assets/images/skill_searing_chains_1797923467531.jpg';
import imgSleightOfFist from '../assets/images/skill_sleight_of_fist_1797923431913.jpg';
import imgFlameGuard from '../assets/images/skill_flame_guard_1797923487179.jpg';
import imgFireblast from '../assets/images/skill_fireblast_1797923487762.jpg';
import imgIgnite from '../assets/images/skill_ignite_1797923488366.jpg';
import imgBloodlust from '../assets/images/skill_bloodlust_1797923488555.jpg';
import imgDisruption from '../assets/images/skill_disruption_1797937939738.jpg';
import imgSoulCatcher from '../assets/images/skill_soul_catcher_1797937939403.jpg';
import imgShadowPoison from '../assets/images/skill_shadow_poison_1797937940240.jpg';
import imgDemonicPurge from '../assets/images/skill_demonic_purge_1797937940441.jpg';
import imgDeathPulse from '../assets/images/skill_death_pulse_1797937940402.jpg';
import imgGhostShroud from '../assets/images/skill_ghost_shroud_1797938023853.jpg';
import imgHeartstopperAura from '../assets/images/skill_heartstopper_aura_1797938023452.jpg';
import imgFlux from '../assets/images/skill_flux_1797938024055.jpg';
import imgMagneticField from '../assets/images/skill_magnetic_field_1797938024857.jpg';
import imgSparkWraith from '../assets/images/skill_spark_wraith_1797938024545.jpg';
import imgDemonicCleanse from '../assets/images/skill_demonic_cleanse_1797938279051.jpg';
import imgSpectralDagger from '../assets/images/skill_spectral_dagger_1797938279951.jpg';
import imgDesolate from '../assets/images/skill_desolate_1797938279444.jpg';
import imgDispersion from '../assets/images/skill_dispersion_1797938280487.jpg';
import imgHaunt from '../assets/images/skill_haunt_1797938280169.jpg';

const PAINTED_ABILITY_IMAGES: Record<string, string> = {
  spawn_spiderlings: imgSpawnSpiderlings,
  spin_web: imgSpinWeb,
  incapacitating_bite: imgIncapacitatingBite,
  insatiable_hunger: imgInsatiableHunger,
  avalanche: imgAvalanche,
  toss: imgToss,
  craggy_exterior: imgCraggyExterior,
  grow: imgGrow,
  shadowraze_near: imgShadowrazeNear,
  shadowraze_medium: imgShadowrazeMedium,
  shadowraze_far: imgShadowrazeFar,
  necromastery: imgNecromastery,
  presence_of_dark_lord: imgPresenceDarkLord,
  requiem_of_souls: imgRequiemOfSouls,
  reapers_scythe: imgReapersScythe,
  ball_lightning: imgBallLightning,
  fire_remnant: imgFireRemnant,
  multicast: imgMulticast,
  phantasm: imgPhantasm,
  song_of_siren: imgSongOfSiren,
  tempest_double: imgTempestDouble,
  wrath_of_nature: imgWrathOfNature,
  hammer: imgHammer,
  aegis: imgAegis,
  charge: imgCharge,
  wrath: imgWrath,
  whirlwind: imgWhirlwind,
  bloodroar: imgBloodroar,
  cleave_slam: imgCleaveSlam,
  earthquake: imgEarthquake,
  earth_stomp: imgEarthStomp,
  obsidian_shell: imgObsidianShell,
  rock_fissure: imgRockFissure,
  titan_rift: imgTitanRift,
  shuriken: imgShuriken,
  shadowstep: imgShadowstep,
  mark: imgMark,
  bladestorm: imgBladestorm,
  volley: imgVolley,
  snare: imgSnare,
  wind_focus: imgWindFocus,
  storm: imgStorm,
  poison_spit: imgPoisonSpit,
  corrosive_spray: imgCorrosiveSpray,
  viper_reflex: imgViperReflex,
  toxic_nova: imgToxicNova,
  frost: imgFrost,
  chain: imgChain,
  arcane_surge: imgArcaneSurge,
  meteor: imgMeteor,
  laser: imgLaser,
  missile: imgMissile,
  march: imgMarch,
  rearm: imgRearm,
  time_rift: imgTimeRift,
  temporal_lock: imgTemporalLock,
  chronos_surge: imgChronosSurge,
  stasis_collapse: imgStasisCollapse,
  chaos_bolt: imgChaosBolt,
  reality_rift: imgRealityRift,
  chaos_strike: imgChaosStrike,
  mirror_image: imgMirrorImage,
  ensnare: imgEnsnare,
  rip_tide: imgRipTide,
  sprout: imgSprout,
  furion_tp: imgFurionTp,
  natures_call: imgNaturesCall,
  static_remnant: imgStaticRemnant,
  electric_vortex: imgElectricVortex,
  overload: imgOverload,
  searing_chains: imgSearingChains,
  sleight_of_fist: imgSleightOfFist,
  flame_guard: imgFlameGuard,
  fireblast: imgFireblast,
  ignite: imgIgnite,
  bloodlust: imgBloodlust,
  disruption: imgDisruption,
  soul_catcher: imgSoulCatcher,
  shadow_poison: imgShadowPoison,
  demonic_purge: imgDemonicPurge,
  death_pulse: imgDeathPulse,
  ghost_shroud: imgGhostShroud,
  heartstopper_aura: imgHeartstopperAura,
  flux: imgFlux,
  magnetic_field: imgMagneticField,
  spark_wraith: imgSparkWraith,
  demonic_cleanse: imgDemonicCleanse,
  spectral_dagger: imgSpectralDagger,
  desolate: imgDesolate,
  dispersion: imgDispersion,
  haunt: imgHaunt,
};

export const AttributeGem: React.FC<{ attribute: string; className?: string }> = ({
  attribute,
  className = 'w-4 h-4',
}) => {
  if (attribute === 'Strength' || attribute === 'Сила') {
    return (
      <svg viewBox="0 0 20 20" className={className} fill="none">
        <polygon points="10,2 18,10 10,18 2,10" fill="#7f1d1d" stroke="#f87171" strokeWidth="1.6" />
        <polygon points="10,5.2 14.8,10 10,14.8 5.2,10" fill="#ef4444" />
      </svg>
    );
  }
  if (attribute === 'Agility' || attribute === 'Ловкость') {
    return (
      <svg viewBox="0 0 20 20" className={className} fill="none">
        <polygon points="10,2 18,10 10,18 2,10" fill="#064e3b" stroke="#34d399" strokeWidth="1.6" />
        <polygon points="10,5.2 14.8,10 10,14.8 5.2,10" fill="#10b981" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <polygon points="10,2 18,10 10,18 2,10" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.6" />
      <polygon points="10,5.2 14.8,10 10,14.8 5.2,10" fill="#3b82f6" />
    </svg>
  );
};

export const HeroEmblem: React.FC<{ classId: HeroClassId; team?: 'radiant' | 'dire'; className?: string }> = ({
  classId,
  team = 'radiant',
  className = 'w-8 h-8',
}) => {
  const radiantAccent: Record<HeroClassId, string> = {
    paladin: '#f5c542',
    mage: '#38bdf8',
    ranger: '#34d399',
    berserker: '#fb7185',
    chaos_knight: '#dc2626',
    tiny: '#94a3b8',
    assassin: '#c084fc',
    naga_siren: '#06b6d4',
    broodmother: '#e11d48',
    engineer: '#fbbf24',
    titan: '#f97316',
    viper: '#84cc16',
    chronomancer: '#e879f9',
    furion: '#22c55e',
    storm_spirit: '#38bdf8',
    ember_spirit: '#f97316',
    shadow_fiend: '#f43f5e',
    ogre_magi: '#f97316',
    arc_warden: '#22d3ee',
    necrophos: '#4ade80',
    shadow_demon: '#e11d48',
    spectre: '#a855f7',
    earth_spirit: '#10b981',
  };
  const accent = team === 'radiant' ? radiantAccent[classId] : '#f87171';
  if (classId === 'paladin') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M18 4L29 9V18C29 25 24 29.5 18 32C12 29.5 7 25 7 18V9L18 4Z" fill="#1e293b" stroke={accent} strokeWidth="2.2" />
        <path d="M18 9V25M12.5 15H23.5" stroke={accent} strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (classId === 'mage') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <polygon points="18,4 28,18 18,32 8,18" fill="#172033" stroke={accent} strokeWidth="2.2" />
        <circle cx="18" cy="18" r="5" fill={accent} />
        <path d="M18 8V12M18 24V28" stroke={accent} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (classId === 'berserker') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M18 5V31" stroke="#cbd5e1" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M18 9C12 7 7 10 6 16C7 21 12 22 18 19Z" fill={`${accent}44`} stroke={accent} strokeWidth="2.1" strokeLinejoin="round" />
        <path d="M18 9C24 7 29 10 30 16C29 21 24 22 18 19Z" fill={`${accent}44`} stroke={accent} strokeWidth="2.1" strokeLinejoin="round" />
        <circle cx="18" cy="14" r="2.2" fill={accent} />
      </svg>
    );
  }
  if (classId === 'assassin') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M8 28L26 10M28 8L22 10L26 14L28 8Z" stroke={accent} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M28 28L10 10M8 8L14 10L10 14L8 8Z" stroke={accent} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11 21L15 25M25 21L21 25" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (classId === 'engineer') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <circle cx="18" cy="18" r="10.5" fill="#1e2430" stroke={accent} strokeWidth="2.2" strokeDasharray="4 2.6" />
        <rect x="8.5" y="14" width="8.5" height="7" rx="3" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.4" />
        <rect x="19" y="14" width="8.5" height="7" rx="3" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.4" />
        <path d="M17 17.5H19" stroke={accent} strokeWidth="2" />
      </svg>
    );
  }
  if (classId === 'titan') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <polygon points="18,4 30,11 28,25 18,32 8,25 6,11" fill="#1c1412" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M18 8L22 16L17 20L21 28" stroke="#fed7aa" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="18" cy="18" r="2.2" fill={accent} />
      </svg>
    );
  }
  if (classId === 'viper') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M10 26C10 17 14 10 26 7C23 15 21 22 14 27L10 26Z" fill="#132212" stroke={accent} strokeWidth="2.1" strokeLinejoin="round" />
        <path d="M11 27L22 13" stroke="#d9f99d" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="24" cy="9" r="2" fill={accent} />
      </svg>
    );
  }
  if (classId === 'chronomancer') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M11 7H25L18 18L25 29H11L18 18L11 7Z" fill="#1d1229" stroke={accent} strokeWidth="2.1" strokeLinejoin="round" />
        <path d="M9 7H27M9 29H27" stroke="#f5d0fe" strokeWidth="2" strokeLinecap="round" />
        <circle cx="18" cy="18" r="2" fill="#f5d0fe" />
      </svg>
    );
  }
  if (classId === 'chaos_knight') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M9 29C9 21 12 13 18 7C22 10 26 14 27 20L21 20L23 29H9Z" fill="#2b0b0e" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M12 11L9 5M21 8L25 4" stroke="#fca5a5" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="19.5" cy="15" r="2" fill="#fef08a" />
        <path d="M11 24H19" stroke="#f97316" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (classId === 'tiny') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M8 22L11 10L19 7L27 12L29 24L22 30H12L8 22Z" fill="#334155" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M12 11L16 8L21 10L19 13L13 13Z" fill="#4ade80" />
        <circle cx="15" cy="18" r="1.8" fill="#67e8f9" />
        <circle cx="22" cy="18" r="1.8" fill="#67e8f9" />
        <path d="M14 24H22" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (classId === 'naga_siren') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M18 5V30M11 12C11 17 14 19 18 19C22 19 25 17 25 12" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M18 5L14 10H22L18 5Z" fill="#fde047" />
        <path d="M8 26C12 23 15 27 18 27C21 27 24 23 28 26" stroke="#67e8f9" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }
  if (classId === 'broodmother') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <ellipse cx="18" cy="21" rx="6.5" ry="7.5" fill="#1f0a12" stroke={accent} strokeWidth="2.2" />
        <circle cx="18" cy="12" r="4" fill="#2e101c" stroke={accent} strokeWidth="2" />
        <circle cx="16.5" cy="11.5" r="1.2" fill="#fda4af" />
        <circle cx="19.5" cy="11.5" r="1.2" fill="#fda4af" />
        <path d="M12 16L6 10M11 20L4 19M12 24L6 29M24 16L30 10M25 20L32 19M24 24L30 29" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        <path d="M18 18L20 22L18 26L16 22Z" fill="#f43f5e" />
      </svg>
    );
  }
  if (classId === 'furion') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M18 5C11 9 8 16 10 25L18 31L26 25C28 16 25 9 18 5Z" fill="#0d2618" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M18 10V27M13 15L18 18L23 15M12 21L18 24L24 21" stroke="#86efac" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (classId === 'storm_spirit') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <circle cx="18" cy="18" r="11" fill="#0c1d30" stroke={accent} strokeWidth="2.2" />
        <path d="M20 7L12 19H18L15 29L24 16H18L20 7Z" fill="#e0f2fe" stroke={accent} strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }
  if (classId === 'ember_spirit') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M18 5C13 11 9 16 10 22C11 27 14.5 30 18 30C21.5 30 25 27 26 22C27 16 23 11 18 5Z" fill="#2c1106" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M18 13C15.5 17 14.5 19.5 15 22.5C15.5 25 16.8 26 18 26C19.2 26 20.5 25 21 22.5C21.5 19.5 20.5 17 18 13Z" fill="#fef08a" />
      </svg>
    );
  }
  if (classId === 'shadow_fiend') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M9 9C11 14 12 16 14 16H22C24 16 25 14 27 9L28 19C28 26 23.5 31 18 31C12.5 31 8 26 8 19L9 9Z" fill="#180710" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
        <path d="M12.5 19.5L16.5 21L13 22.5Z" fill="#fda4af" />
        <path d="M23.5 19.5L19.5 21L23 22.5Z" fill="#fda4af" />
        <path d="M14 26C16 24.5 20 24.5 22 26" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    );
  }
  if (classId === 'ogre_magi') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <circle cx="13" cy="18" r="7" fill="#2c3e5e" stroke={accent} strokeWidth="2" />
        <circle cx="23" cy="18" r="7" fill="#3a4a6e" stroke={accent} strokeWidth="2" />
        <circle cx="11.5" cy="17" r="1.4" fill="#fef08a" />
        <circle cx="24.5" cy="17" r="1.4" fill="#67e8f9" />
        <path d="M10 21C11.5 22.5 14 22.5 15.5 21M20.5 21C22 22.5 24.5 22.5 26 21" stroke="#fde68a" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M18 6L19.8 10L18 12L16.2 10L18 6Z" fill="#facc15" />
      </svg>
    );
  }
  if (classId === 'arc_warden') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <circle cx="18" cy="18" r="11" fill="#0d2238" stroke={accent} strokeWidth="2.1" />
        <path d="M18 7C12 12 12 24 18 29C24 24 24 12 18 7Z" fill="#164e63" stroke="#a5f3fc" strokeWidth="1.6" />
        <path d="M11 16L18 19L25 14M12 22L18 19L24 23" stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="18" cy="19" r="2.2" fill="#fff" />
      </svg>
    );
  }
  if (classId === 'necrophos') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M10 28C10 17 12 9 18 6C24 9 26 17 26 28L18 31L10 28Z" fill="#0d2417" stroke={accent} strokeWidth="2.1" strokeLinejoin="round" />
        <circle cx="14.5" cy="17.5" r="2" fill="#86efac" />
        <circle cx="21.5" cy="17.5" r="2" fill="#86efac" />
        <path d="M14 24C16 26 20 26 22 24" stroke="#4ade80" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M26 7C30 9 31 14 28 19" stroke="#bef264" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }
  if (classId === 'shadow_demon') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M9 11L13.5 16L18 11L22.5 16L27 11L24.5 22L18 30L11.5 22L9 11Z" fill="#210b36" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
        <path d="M12 10L7.5 4.5M24 10L28.5 4.5" stroke="#e879f9" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M13 19.5L16.2 21M23 19.5L19.8 21" stroke="#f0abfc" strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="18" cy="25.5" r="1.8" fill="#d946ef" />
      </svg>
    );
  }
  if (classId === 'spectre') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <circle cx="18" cy="18" r="12" fill="#18072b" stroke={accent} strokeWidth="1.9" />
        <path d="M18 6C11 11 9 20 14 29L18 25L22 29C27 20 25 11 18 6Z" fill="#3b1263" stroke="#e879f9" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M13.5 16.5L16.5 18L13.5 19" stroke="#f5d0fe" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M22.5 16.5L19.5 18L22.5 19" stroke="#f5d0fe" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (classId === 'earth_spirit') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <polygon points="18,4 28,11 26,27 18,32 10,27 8,11" fill="#133829" stroke={accent} strokeWidth="2.1" strokeLinejoin="round" />
        <polygon points="18,8 23,14 18,22 13,14" fill="#1f5c43" stroke="#d9a441" strokeWidth="1.3" />
        <rect x="12.5" y="14.5" width="3.5" height="2" rx="0.5" fill="#6ee7b7" />
        <rect x="20" y="14.5" width="3.5" height="2" rx="0.5" fill="#6ee7b7" />
        <path d="M14.5 23.5L18 26.5L21.5 23.5" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none">
      <path d="M11 6C21 10 21 26 11 30" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M11 7V29" stroke="#cbd5e1" strokeWidth="1.4" />
      <path d="M10 18H28M23 13L29 18L23 23" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

function renderAbilityGlyph(id: string, color: string): React.ReactNode {
  switch (id) {
    case 'spawn_spiderlings':
      return (
        <>
          <path d="M8.5 11.5L3.5 7.5M8 13.5L2.5 13.5M8.5 16L4 20M15.5 11.5L20.5 7.5M16 13.5L21.5 13.5M15.5 16L20 20" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M8.5 11.5L3.5 7.5M15.5 11.5L20.5 7.5" stroke="#fecdd3" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
          <ellipse cx="12" cy="14" rx="4.4" ry="4.8" fill="#1e0710" stroke={color} strokeWidth="1.9" />
          <ellipse cx="12" cy="14.5" rx="2.1" ry="2.5" fill={color} opacity="0.75" />
          <circle cx="12" cy="7.6" r="2.6" fill="#2a0a16" stroke={color} strokeWidth="1.6" />
          <circle cx="10.9" cy="7.2" r="0.8" fill="#fef08a" />
          <circle cx="13.1" cy="7.2" r="0.8" fill="#fef08a" />
        </>
      );
    case 'spin_web':
      return (
        <>
          <path d="M12 2V22M2 12H22M4.5 4.5L19.5 19.5M19.5 4.5L4.5 19.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" opacity="0.9" />
          <polygon points="12,3.5 18,6 20.5,12 18,18 12,20.5 6,18 3.5,12 6,6" stroke="#f8fafc" strokeWidth="1.35" fill={`${color}1f`} />
          <polygon points="12,7.5 15.2,8.8 16.5,12 15.2,15.2 12,16.5 8.8,15.2 7.5,12 8.8,8.8" stroke="#e2e8f0" strokeWidth="1.2" fill="none" />
          <circle cx="12" cy="12" r="1.8" fill="#ffffff" />
        </>
      );
    case 'incapacitating_bite':
      return (
        <>
          <path d="M4.2 6.2C8.4 6.2 10.6 10.8 10 18.8C6.6 14.8 4.8 10.8 4.2 6.2Z" fill={color} stroke="#f5d0fe" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M19.8 6.2C15.6 6.2 13.4 10.8 14 18.8C17.4 14.8 19.2 10.8 19.8 6.2Z" fill={color} stroke="#f5d0fe" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M6.4 8.5C7.8 9.8 8.6 12.2 8.8 15" stroke="#fdf4ff" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
          <path d="M17.6 8.5C16.2 9.8 15.4 12.2 15.2 15" stroke="#fdf4ff" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
          <path d="M12 13.5C10.8 15.5 9.8 17 9.8 18.3A2.2 2.2 0 0 0 14.2 18.3C14.2 17 13.2 15.5 12 13.5Z" fill="#d946ef" stroke="#fae8ff" strokeWidth="1.1" />
        </>
      );
    case 'insatiable_hunger':
      return (
        <>
          <path d="M12 2.5C6.8 7.6 4.5 11.6 4.5 15.4C4.5 19.2 7.8 21.5 12 21.5C16.2 21.5 19.5 19.2 19.5 15.4C19.5 11.6 17.2 7.6 12 2.5Z" fill={`${color}cc`} stroke="#fecdd3" strokeWidth="1.4" />
          <path d="M12 6.8C9.2 10.2 8 12.8 8 15.2C8 17.4 9.8 19 12 19C14.2 19 16 17.4 16 15.2C16 12.8 14.8 10.2 12 6.8Z" fill="#4c0519" opacity="0.65" />
          <path d="M8.5 12.8L10.3 17.6L12 14.2L13.7 17.6L15.5 12.8" stroke="#fff1f2" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9.6" cy="10.8" r="1.1" fill="#ffe4e6" />
        </>
      );
    case 'sprout':
      return (
        <>
          <circle cx="12" cy="12" r="8.8" fill={`${color}26`} stroke={color} strokeWidth="1.6" strokeDasharray="3.2 2" />
          <path d="M12 20V9.5" stroke="#bbf7d0" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M12 13C7.8 13 5.5 9.8 5.5 6.8C8.8 6.8 12 8.8 12 13Z" fill={color} stroke="#dcfce7" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M12 10.5C16.2 10.5 18.5 7.3 18.5 4.3C15.2 4.3 12 6.3 12 10.5Z" fill="#4ade80" stroke="#dcfce7" strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="12" cy="19.5" r="1.6" fill="#86efac" />
        </>
      );
    case 'furion_tp':
      return (
        <>
          <ellipse cx="12" cy="18.2" rx="7.8" ry="2.9" fill={`${color}44`} stroke={color} strokeWidth="1.8" />
          <ellipse cx="12" cy="18.2" rx="4.2" ry="1.4" fill="#bbf7d0" opacity="0.65" />
          <path d="M12 17V3.8" stroke="#dcfce7" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M7.5 8.5L12 3.2L16.5 8.5" stroke="#86efac" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6.5 14L8.2 11.5M17.5 14L15.8 11.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'natures_call':
      return (
        <>
          <path d="M12 2.2L5.5 11.5H9.2L6.8 17.5H17.2L14.8 11.5H18.5L12 2.2Z" fill={color} stroke="#dcfce7" strokeWidth="1.35" strokeLinejoin="round" />
          <rect x="10.2" y="17.5" width="3.6" height="4" rx="0.8" fill="#78350f" stroke="#fde68a" strokeWidth="0.9" />
          <circle cx="10.6" cy="11.5" r="1" fill="#fef08a" />
          <circle cx="13.4" cy="11.5" r="1" fill="#fef08a" />
        </>
      );
    case 'wrath_of_nature':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" fill={`${color}22`} stroke={color} strokeWidth="1.2" opacity="0.7" />
          <path d="M13.5 1.8L4.5 13.2H10.8L8.5 22.2L19.8 9.8H13.2L13.5 1.8Z" fill="#ecfccb" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12.6 5.5L8.2 12H12.2L10.8 17.5L16.5 10.8H12.5L12.6 5.5Z" fill={color} opacity="0.7" />
        </>
      );
    case 'static_remnant':
      return (
        <>
          <ellipse cx="12" cy="19.2" rx="7" ry="2.2" fill={`${color}44`} stroke={color} strokeWidth="1.3" />
          <circle cx="12" cy="6.8" r="3.4" fill="#e0f2fe" stroke={color} strokeWidth="1.6" />
          <path d="M6.8 19.2L8.8 11.8H15.2L17.2 19.2Z" fill={`${color}cc`} stroke="#e0f2fe" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M2.8 10L6.8 11.6M21.2 10L17.2 11.6M4.2 5.2L7.2 6.8M19.8 5.2L16.8 6.8" stroke="#bae6fd" strokeWidth="1.7" strokeLinecap="round" />
        </>
      );
    case 'electric_vortex':
      return (
        <>
          <path d="M12 3.2A8.8 8.8 0 1 1 4.4 16.4" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M12 6.8A5.2 5.2 0 1 1 7.4 14.5" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 10A2 2 0 1 1 10.2 12.8" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="12" r="1.9" fill="#e0f2fe" />
        </>
      );
    case 'overload':
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={`${color}33`} stroke={color} strokeWidth="1.3" strokeDasharray="3 2" />
          <path d="M12 1.8V5.8M12 18.2V22.2M1.8 12H5.8M18.2 12H22.2M4.8 4.8L7.8 7.8M16.2 16.2L19.2 19.2M19.2 4.8L16.2 7.8M7.8 16.2L4.8 19.2" stroke="#bae6fd" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="12" r="5.2" fill={color} stroke="#e0f2fe" strokeWidth="1.6" />
          <path d="M12.6 8.2L9.8 12.4H12.2L11.2 15.8L14.4 11.4H12L12.6 8.2Z" fill="#ffffff" />
        </>
      );
    case 'ball_lightning':
      return (
        <>
          <path d="M1.8 7.8H9.2M2.6 12H10.2M1.8 16.2H9.2" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="14.6" cy="12" r="6.8" fill={`${color}dd`} stroke="#e0f2fe" strokeWidth="1.8" />
          <circle cx="14.6" cy="12" r="4.1" fill="#bae6fd" />
          <path d="M15.4 7.5L12.2 12.4H14.8L13.5 16.5L17.4 11.2H14.8L15.4 7.5Z" fill="#ffffff" />
        </>
      );
    case 'searing_chains':
      return (
        <>
          <rect x="2.8" y="8.4" width="9" height="6.8" rx="3.4" transform="rotate(-35 7.3 11.8)" fill="#450a0a" stroke={color} strokeWidth="2.3" />
          <rect x="12.2" y="8.4" width="9" height="6.8" rx="3.4" transform="rotate(-35 16.7 11.8)" fill="#450a0a" stroke="#fef08a" strokeWidth="2.3" />
          <path d="M9.5 13.5L14.5 10.2" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="11.9" r="1.5" fill="#fef08a" />
        </>
      );
    case 'sleight_of_fist':
      return (
        <>
          <path d="M3.5 19.8L18.8 5" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M3.5 19.8L18.8 5" stroke="#fef08a" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M13 4.2L20.2 4.5L19.4 11.8" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5.5 12.5C10.2 9.2 13.8 12.5 16.2 18.8" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="18.6" cy="5.4" r="2" fill="#ffffff" />
        </>
      );
    case 'flame_guard':
      return (
        <>
          <path d="M12 2.2L20.4 6.2V12.8C20.4 17.6 16.8 20.6 12 22.2C7.2 20.6 3.6 17.6 3.6 12.8V6.2L12 2.2Z" fill={`${color}cc`} stroke="#fde68a" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 4.6L18 7.5V12.5C18 16.1 15.3 18.5 12 19.8C8.7 18.5 6 16.1 6 12.5V7.5L12 4.6Z" fill="#450a0a" opacity="0.65" />
          <path d="M12 6.8C9.2 10.6 8.4 12.6 9.2 15C9.9 16.8 11 17.5 12 17.5C13 17.5 14.1 16.8 14.8 15C15.6 12.6 14.8 10.6 12 6.8Z" fill="#fb923c" stroke="#fef08a" strokeWidth="1.2" />
          <circle cx="12" cy="14.6" r="1.7" fill="#fffbeb" />
        </>
      );
    case 'fire_remnant':
      return (
        <>
          <ellipse cx="12" cy="19.5" rx="6.8" ry="2.2" fill={`${color}55`} />
          <path d="M12 2.2C8.2 6.8 6 10.2 7.2 14.6C8 17.6 9.8 19.8 12 20.6C14.2 19.8 16 17.6 16.8 14.6C18 10.2 15.8 6.8 12 2.2Z" fill={color} stroke="#fef08a" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 7.5C10.2 10.2 9.4 12.2 10 14.6C10.5 16.3 11.2 17.2 12 17.5C12.8 17.2 13.5 16.3 14 14.6C14.6 12.2 13.8 10.2 12 7.5Z" fill="#fde047" />
          <circle cx="12" cy="14.2" r="1.8" fill="#ffffff" />
        </>
      );
    case 'reality':
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={`${color}33`} stroke={color} strokeWidth="1.8" strokeDasharray="3 2" />
          <path d="M12 4.5L17.5 12L12 19.5L6.5 12L12 4.5Z" fill={`${color}cc`} stroke="#f5d0fe" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M9.2 12H14.8M12 9.2L14.8 12L12 14.8" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'boulder_smash':
      return (
        <>
          <polygon points="5,15 10,8 16,10 17,16 11,19" fill="#1f5c43" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M15.5 12H21.5M18.5 8.8L21.5 12L18.5 15.2" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'rolling_boulder':
      return (
        <>
          <circle cx="12" cy="12" r="7.5" fill="#164230" stroke={color} strokeWidth="2" />
          <path d="M7.5 10C10 6.5 14.5 7 16.5 10.5M16.5 14C14 17.5 9.5 17 7.5 13.5" stroke="#a7f3d0" strokeWidth="1.8" strokeLinecap="round" />
          <polygon points="12,8.5 15,12 12,15.5 9,12" fill={color} />
        </>
      );
    case 'geomagnetic_grip':
      return (
        <>
          <polygon points="14,5 20,9 19,16 14,19 9,16 8,9" fill="#133829" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M11 12H3.5M6.5 8.8L3.5 12L6.5 15.2" stroke="#6ee7b7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.5 11.5H15.5M14 10V13" stroke="#fef08a" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case 'magnetize':
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={`${color}30`} stroke={color} strokeWidth="1.8" />
          <circle cx="12" cy="12" r="4.5" stroke="#a7f3d0" strokeWidth="1.6" strokeDasharray="3 2" />
          <polygon points="12,6.5 16.5,12 12,17.5 7.5,12" fill="#34d399" stroke="#fef08a" strokeWidth="1" />
        </>
      );
    case 'stone_remnant':
      return (
        <>
          <polygon points="12,3 17.5,7.5 16.5,18.5 12,21 7.5,18.5 6.5,7.5" fill="#1b4d38" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="12,6.5 14.8,10.5 12,16.5 9.2,10.5" fill="#34d399" />
          <rect x="9.5" y="10" width="2" height="1.3" fill="#fef08a" />
          <rect x="12.5" y="10" width="2" height="1.3" fill="#fef08a" />
        </>
      );
    case 'enchant_remnant':
      return (
        <>
          <polygon points="12,3 18,8 17,19 12,21.5 7,19 6,8" fill="#134e4a" stroke="#fde047" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3.4" fill="#34d399" stroke="#fef08a" strokeWidth="1.2" />
          <path d="M12 5.5V7.5M12 16.5V18.5M5.5 12H7.5M16.5 12H18.5" stroke="#fef08a" strokeWidth="1.3" strokeLinecap="round" />
        </>
      );
    case 'fireblast':
      return (
        <>
          <circle cx="12" cy="13.4" r="7.2" fill={color} stroke="#fde68a" strokeWidth="1.6" />
          <path d="M12 2.4C8.8 7 7.4 9.8 9 13.8C10 16 11 16.8 12 17C13 16.8 14 16 15 13.8C16.6 9.8 15.2 7 12 2.4Z" fill="#fef08a" stroke="#fb923c" strokeWidth="1" />
          <circle cx="12" cy="13.4" r="2.2" fill="#ffffff" />
        </>
      );
    case 'ignite':
      return (
        <>
          <path d="M6.2 17.8C6.2 12.4 9.6 9 12 3.8C14.4 9 17.8 12.4 17.8 17.8C17.8 20.2 15.4 21.6 12 21.6C8.6 21.6 6.2 20.2 6.2 17.8Z" fill={color} stroke="#fef08a" strokeWidth="1.4" />
          <path d="M9.4 17.8C9.4 14.6 10.8 12.6 12 9.8C13.2 12.6 14.6 14.6 14.6 17.8C14.6 19.1 13.5 19.8 12 19.8C10.5 19.8 9.4 19.1 9.4 17.8Z" fill="#fde047" />
          <circle cx="18.6" cy="6.6" r="2" fill="#fde047" />
          <circle cx="5.6" cy="8.4" r="1.5" fill="#fb923c" />
        </>
      );
    case 'bloodlust':
      return (
        <>
          <path d="M12 3L19.8 10.8H15.4V20.5H8.6V10.8H4.2L12 3Z" fill={color} stroke="#fecaca" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 6.8L15.4 10.2H13.4V18H10.6V10.2H8.6L12 6.8Z" fill="#fef08a" opacity="0.85" />
          <circle cx="12" cy="13.8" r="1.6" fill="#ffffff" />
        </>
      );
    case 'multicast':
      return (
        <>
          <path d="M8.5 12L15.5 7.5M8.5 12L15.5 16.5" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
          <circle cx="7.4" cy="12" r="4.8" fill={color} stroke="#fde68a" strokeWidth="1.5" />
          <circle cx="16.6" cy="7.4" r="3.9" fill="#facc15" stroke="#fef9c3" strokeWidth="1.4" />
          <circle cx="16.6" cy="16.6" r="3.9" fill="#f97316" stroke="#ffedd5" strokeWidth="1.4" />
          <circle cx="7.4" cy="12" r="1.6" fill="#fffbeb" />
          <circle cx="16.6" cy="7.4" r="1.2" fill="#ffffff" />
          <circle cx="16.6" cy="16.6" r="1.2" fill="#fff7ed" />
        </>
      );
    case 'flux':
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={`${color}33`} stroke={color} strokeWidth="1.8" strokeDasharray="3.4 2" />
          <path d="M5.5 12C8.2 7.5 10.8 16.5 13.5 12C15.5 8.5 17 14.5 18.5 12" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.2" fill="#ffffff" opacity="0.9" />
        </>
      );
    case 'magnetic_field':
      return (
        <>
          <circle cx="12" cy="12" r="8.8" fill={`${color}44`} stroke={color} strokeWidth="2" />
          <circle cx="12" cy="12" r="5.3" fill={`${color}22`} stroke="#a5f3fc" strokeWidth="1.6" />
          <path d="M12 3.2V6.7M12 17.3V20.8M3.2 12H6.7M17.3 12H20.8" stroke="#ecfeff" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2" fill="#ffffff" />
        </>
      );
    case 'spark_wraith':
      return (
        <>
          <circle cx="12" cy="12" r="7.5" fill={`${color}33`} />
          <path d="M12 2.4L15 9.2L21.6 12L15 14.8L12 21.6L9 14.8L2.4 12L9 9.2L12 2.4Z" fill={color} stroke="#e0f2fe" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.5" fill="#ffffff" />
        </>
      );
    case 'tempest_double':
      return (
        <>
          <circle cx="8" cy="8.2" r="3.2" fill={color} stroke="#bae6fd" strokeWidth="1.3" />
          <path d="M3.4 19.6C3.4 15.2 5.4 13 8 13C10.6 13 12.6 15.2 12.6 19.6Z" fill={`${color}aa`} stroke="#bae6fd" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="16" cy="8.2" r="3.2" fill="#cffafe" stroke={color} strokeWidth="1.4" />
          <path d="M11.4 19.6C11.4 15.2 13.4 13 16 13C18.6 13 20.6 15.2 20.6 19.6Z" fill="#a5f3fc88" stroke="#e0f2fe" strokeWidth="1.4" strokeLinejoin="round" />
        </>
      );
    case 'death_pulse':
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={`${color}44`} stroke={color} strokeWidth="1.8" />
          <path d="M12 2.6V6.2M12 17.8V21.4M2.6 12H6.2M17.8 12H21.4M5.4 5.4L8 8M16 16L18.6 18.6M18.6 5.4L16 8M8 16L5.4 18.6" stroke="#bbf7d0" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="12" r="3.6" fill="#dcfce7" stroke={color} strokeWidth="1.4" />
        </>
      );
    case 'ghost_shroud':
      return (
        <>
          <path d="M12 2.6C7.6 2.6 5.2 6.2 5.2 11V19.6L8.6 17.2L12 20L15.4 17.2L18.8 19.6V11C18.8 6.2 16.4 2.6 12 2.6Z" fill={`${color}bb`} stroke="#dcfce7" strokeWidth="1.5" strokeLinejoin="round" />
          <ellipse cx="9.6" cy="10.4" rx="1.4" ry="1.8" fill="#052e16" />
          <ellipse cx="14.4" cy="10.4" rx="1.4" ry="1.8" fill="#052e16" />
          <circle cx="9.6" cy="10.2" r="0.8" fill="#f0fdf4" />
          <circle cx="14.4" cy="10.2" r="0.8" fill="#f0fdf4" />
        </>
      );
    case 'heartstopper_aura':
      return (
        <>
          <circle cx="12" cy="12" r="9" fill={`${color}26`} stroke={color} strokeWidth="1.2" strokeDasharray="3 2" />
          <path d="M12 20.2C12 20.2 4.6 15 4.6 9.4C4.6 6.5 6.8 4.6 9.2 4.6C10.8 4.6 11.6 5.8 12 6.6C12.4 5.8 13.2 4.6 14.8 4.6C17.2 4.6 19.4 6.5 19.4 9.4C19.4 15 12 20.2 12 20.2Z" fill={`${color}cc`} stroke="#dcfce7" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M7.2 12H10L11.4 8.2L13.2 15.2L14.5 12H16.8" stroke="#ecfccb" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'reapers_scythe':
      return (
        <>
          <path d="M18.2 4.6C12 3.8 6.8 6 4 11.6C8 9.2 12.6 9.4 16 11.2Z" fill={color} stroke="#d9f99d" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M5.2 20.8L18.2 4.6" stroke="#ecfccb" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="18.2" cy="4.6" r="1.8" fill="#fef08a" />
        </>
      );
    case 'disruption':
      return (
        <>
          <circle cx="12" cy="12" r="7.5" fill={`${color}33`} stroke="#f0abfc" strokeWidth="1.8" strokeDasharray="3 2" />
          <circle cx="12" cy="12" r="3.4" fill="#1e0a33" stroke={color} strokeWidth="1.6" />
          <path d="M12 3.2V6.2M12 17.8V20.8M3.2 12H6.2M17.8 12H20.8" stroke="#f5d0fe" strokeWidth="1.7" strokeLinecap="round" />
        </>
      );
    case 'soul_catcher':
      return (
        <>
          <circle cx="12" cy="12" r="8" fill={`${color}2a`} stroke={color} strokeWidth="1.6" />
          <path d="M12 5.5L14.5 10L19 12L14.5 14L12 18.5L9.5 14L5 12L9.5 10L12 5.5Z" fill={color} stroke="#fae8ff" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="1.9" fill="#ffffff" />
        </>
      );
    case 'shadow_poison':
      return (
        <>
          <path d="M4.5 16.5C8 14.5 10.5 7 15.5 6.5C17.5 6.3 19.2 7.5 19.8 9.2C17.2 9.4 15 11.4 14.2 14.2C13.6 16.2 11.8 17.8 9.2 18.2Z" fill={color} stroke="#e9d5ff" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="8" cy="9" r="1.6" fill="#d946ef" />
          <circle cx="18.2" cy="16.2" r="2.1" fill="#c084fc" stroke="#f3e8ff" strokeWidth="1" />
        </>
      );
    case 'demonic_purge':
      return (
        <>
          <path d="M12 3.2L15.4 9.6L21.2 11.8L15.4 14.2L12 20.8L8.6 14.2L2.8 11.8L8.6 9.6L12 3.2Z" fill={`${color}bb`} stroke="#f5d0fe" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3" fill="#2e0b42" stroke="#f0abfc" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="1.3" fill="#ffffff" />
        </>
      );
    case 'shadowraze_near':
      return (
        <>
          <ellipse cx="12" cy="18.2" rx="7.6" ry="3" fill={`${color}88`} stroke="#fda4af" strokeWidth="1.4" />
          <path d="M8.6 18.2L9.8 8.8L12 13L14.2 5.8L15.8 18.2Z" fill={color} stroke="#ffe4e6" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="12" cy="18" r="2.2" fill="#fff1f2" />
        </>
      );
    case 'shadowraze_medium':
      return (
        <>
          <ellipse cx="12" cy="17.8" rx="8.2" ry="3.2" fill={`${color}99`} stroke="#fda4af" strokeWidth="1.4" />
          <path d="M7 17.8L9.2 6.8L12 11.8L14.8 4.4L17 17.8Z" fill={color} stroke="#ffe4e6" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="12" cy="17.6" r="2.4" fill="#fff1f2" />
        </>
      );
    case 'shadowraze_far':
      return (
        <>
          <ellipse cx="12" cy="17.4" rx="8.6" ry="3.4" fill={`${color}aa`} stroke="#ffe4e6" strokeWidth="1.4" />
          <path d="M5.8 17.4L8.6 4.8L12 10.2L15.4 2.8L18.2 17.4Z" fill={color} stroke="#fff1f2" strokeWidth="1.35" strokeLinejoin="round" />
          <circle cx="12" cy="17.2" r="2.6" fill="#ffffff" />
        </>
      );
    case 'necromastery':
      return (
        <>
          <circle cx="6" cy="8.2" r="1.8" fill={color} stroke="#fecdd3" strokeWidth="0.9" />
          <circle cx="18" cy="8.2" r="1.8" fill={color} stroke="#fecdd3" strokeWidth="0.9" />
          <path d="M12 3.2C8 7.2 6.2 11.6 7.4 16C8.5 19.2 10.2 20.8 12 20.8C13.8 20.8 15.5 19.2 16.6 16C17.8 11.6 16 7.2 12 3.2Z" fill="#2a0714" stroke={color} strokeWidth="1.9" />
          <path d="M12 7.5C9.8 10 9.2 12.6 10 15.2C10.5 16.8 11.2 17.6 12 17.6C12.8 17.6 13.5 16.8 14 15.2C14.8 12.6 14.2 10 12 7.5Z" fill={color} />
          <circle cx="12" cy="13.8" r="2.1" fill="#fff1f2" />
        </>
      );
    case 'presence_of_dark_lord':
      return (
        <>
          <circle cx="12" cy="12" r="9" fill={`${color}33`} stroke={color} strokeWidth="1.6" strokeDasharray="3.2 2" />
          <circle cx="12" cy="12" r="5.6" fill="#18050d" stroke="#fda4af" strokeWidth="1.6" />
          <path d="M12 6.6L16.2 12L12 17.4L7.8 12Z" fill={color} stroke="#ffe4e6" strokeWidth="1" />
          <circle cx="12" cy="12" r="1.6" fill="#fff1f2" />
        </>
      );
    case 'requiem_of_souls':
      return (
        <>
          <path d="M12 2V7M12 17V22M2 12H7M17 12H22M4.8 4.8L8.4 8.4M15.6 15.6L19.2 19.2M19.2 4.8L15.6 8.4M8.4 15.6L4.8 19.2" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 2V7M12 17V22M2 12H7M17 12H22" stroke="#ffe4e6" strokeWidth="1.1" strokeLinecap="round" />
          <circle cx="12" cy="12" r="4.6" fill={color} stroke="#ffe4e6" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2" fill="#ffffff" />
        </>
      );
    case 'hammer':
      return (
        <>
          <path d="M12 10.6V20.6" stroke="#e2e8f0" strokeWidth="3.4" strokeLinecap="round" />
          <rect x="4.5" y="3.5" width="15" height="8" rx="1.8" fill={color} stroke="#fef3c7" strokeWidth="1.5" />
          <path d="M6.5 6H17.5" stroke="#ffffff" strokeWidth="1.2" opacity="0.55" strokeLinecap="round" />
        </>
      );
    case 'aegis':
      return (
        <>
          <path d="M12 2.4L20.4 6.2V12.6C20.4 17.4 16.8 20.6 12 22C7.2 20.6 3.6 17.4 3.6 12.6V6.2L12 2.4Z" fill={`${color}cc`} stroke="#fef9c3" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 5.2L17.4 7.7V12.3C17.4 15.6 15 17.8 12 19C9 17.8 6.6 15.6 6.6 12.3V7.7L12 5.2Z" fill="#1e293b" opacity="0.55" />
          <circle cx="12" cy="12" r="2.8" fill="#fef08a" stroke="#ffffff" strokeWidth="1" />
        </>
      );
    case 'charge':
    case 'cleave_slam':
      return (
        <>
          <path d="M3 6.8H9.5M2.2 12H16.5M3 17.2H9.5" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M12.2 5.2L20.4 12L12.2 18.8L14.8 12Z" fill={color} stroke="#fff7ed" strokeWidth="1.3" strokeLinejoin="round" />
        </>
      );
    case 'wrath':
      return (
        <>
          <ellipse cx="12" cy="19.2" rx="8" ry="2.8" fill={`${color}66`} stroke={color} strokeWidth="1.8" />
          <path d="M12 1.8V17.8" stroke="#fef9c3" strokeWidth="4" strokeLinecap="round" />
          <path d="M12 1.8V17.8" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M5.2 5.6L8.8 9.2M18.8 5.6L15.2 9.2" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'frost':
      return (
        <>
          <path d="M12 2.4V21.6M2.4 12H21.6M5 5L19 19M19 5L5 19" stroke="#e0f2fe" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M12 2.4L9.8 5M12 2.4L14.2 5M12 21.6L9.8 19M12 21.6L14.2 19M2.4 12L5 9.8M2.4 12L5 14.2M21.6 12L19 9.8M21.6 12L19 14.2" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="12,7.8 15.8,12 12,16.2 8.2,12" fill={color} stroke="#ffffff" strokeWidth="1.2" />
        </>
      );
    case 'chain':
      return (
        <>
          <path d="M14.4 1.6L5 13H11.6L9.4 22.4L19.4 10.6H12.6L14.4 1.6Z" fill="#e0f2fe" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M13 5L8.6 11.8H12.6L11.2 17.5L16.2 11.4H12.2L13 5Z" fill={color} opacity="0.65" />
        </>
      );
    case 'arcane_surge':
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={`${color}33`} stroke={color} strokeWidth="1.7" strokeDasharray="3.2 2" />
          <path d="M12 3.2L14.8 9.2L20.8 12L14.8 14.8L12 20.8L9.2 14.8L3.2 12L9.2 9.2L12 3.2Z" fill={color} stroke="#e0f2fe" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2" fill="#ffffff" />
        </>
      );
    case 'blink':
      return (
        <>
          <circle cx="12" cy="12" r="7.8" fill={`${color}33`} stroke={color} strokeWidth="1.9" strokeDasharray="3.4 2" />
          <path d="M4.2 19.8L12 12L19.8 4.2" stroke="#e0f2fe" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          <circle cx="12" cy="12" r="3.4" fill="#e0f2fe" stroke={color} strokeWidth="1.5" />
        </>
      );
    case 'meteor':
      return (
        <>
          <path d="M11 10L20.5 2.5M13.5 13.5L21.5 6.8M8 9.2L15.8 2.2" stroke="#fde047" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M10.5 11.5L19 4" stroke={color} strokeWidth="3.6" strokeLinecap="round" opacity="0.55" />
          <circle cx="9" cy="15.2" r="5.6" fill={color} stroke="#fef08a" strokeWidth="1.6" />
          <circle cx="8" cy="14" r="2.2" fill="#fffbeb" />
        </>
      );
    case 'volley':
      return (
        <>
          <path d="M3.5 18.5L19.5 4.5M3 12H21M3.5 5.5L19.5 19.5" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M15.8 4.2L20 4.2L19.6 8.2M17.2 9.4L21.2 12L17.2 14.6M19.6 15.8L20 19.8L15.8 19.8" stroke="#ecfccb" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'storm':
      return (
        <>
          <circle cx="12" cy="12" r="8.6" fill={`${color}33`} stroke="#ecfdf5" strokeWidth="1.3" strokeDasharray="3.5 2" />
          <path d="M3 7.5L18.5 7.5M14.5 4.2L19.5 7.5L14.5 10.8" stroke="#fef08a" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M2 12L21 12M16.5 8.8L21.6 12L16.5 15.2" stroke="#ecfdf5" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3 16.5L18.5 16.5M14.5 13.2L19.5 16.5L14.5 19.8" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4.5 5.2L9.5 12L4.5 18.8" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
        </>
      );
    case 'snare':
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={`${color}26`} stroke={color} strokeWidth="2" />
          <path d="M6.2 12L12 6.2L17.8 12L12 17.8Z" fill={`${color}88`} stroke="#ecfdf5" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="1.9" fill="#ffffff" />
        </>
      );
    case 'evade':
    case 'wind_focus':
      return (
        <>
          <path d="M3.5 16.4C6.5 8.8 12.8 5.6 20.5 5.6" stroke={color} strokeWidth="2.7" strokeLinecap="round" />
          <path d="M14.8 2.6L20.8 5.6L16 10.2" stroke="#ecfdf5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4.5 19.5H16.8" stroke="#bbf7d0" strokeWidth="1.9" strokeLinecap="round" opacity="0.8" />
        </>
      );
    case 'whirlwind':
      return (
        <>
          <path d="M12 3.4A8.6 8.6 0 1 1 4.6 16.6" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M2.6 12L4.8 17.2L9.8 14.8" stroke="#fef3c7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3.4" fill={color} stroke="#ffffff" strokeWidth="1.2" />
        </>
      );
    case 'bloodroar':
      return (
        <>
          <path d="M12 2.6C7.6 6.8 5.2 10.8 5.2 14.2A6.8 6.8 0 0 0 18.8 14.2C18.8 10.8 16.4 6.8 12 2.6Z" fill={`${color}cc`} stroke="#fecaca" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12.4 8.8L9.6 13.4H12.4L10.8 17.8L14.8 12.6H12L12.4 8.8Z" fill="#fff1f2" />
        </>
      );
    case 'leap':
      return (
        <>
          <ellipse cx="17.8" cy="18.6" rx="4.6" ry="2" fill={`${color}66`} stroke="#fde68a" strokeWidth="1.4" />
          <path d="M3.5 17.6C6.2 7.6 13.2 5.4 19.2 10.2" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M14.4 11.2L20 11.2L18 5.8" stroke="#fef3c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'earthquake':
      return (
        <>
          <path d="M1.8 16.2H6.5L9.6 7.4L12.8 18.4L16 10.4L18.2 16.2H22.2" stroke="#fed7aa" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3.5 20.2H20.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'shuriken':
      return (
        <>
          <path d="M12 1.8L14.8 9.2L22.2 12L14.8 14.8L12 22.2L9.2 14.8L1.8 12L9.2 9.2L12 1.8Z" fill={color} stroke="#f5d0fe" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.8" fill="#090d12" stroke="#f5d0fe" strokeWidth="1.4" />
        </>
      );
    case 'shadowstep':
      return (
        <>
          <path d="M4.8 17.6C7.8 9.8 13.6 6.8 19.8 6.8" stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeDasharray="3.2 2.4" />
          <circle cx="5.6" cy="17.6" r="2.5" fill={`${color}44`} stroke="#e9d5ff" strokeWidth="1.6" />
          <circle cx="18.2" cy="6.8" r="3.4" fill={color} stroke="#ffffff" strokeWidth="1.4" />
        </>
      );
    case 'mark':
      return (
        <>
          <circle cx="12" cy="12" r="7.4" fill={`${color}33`} stroke={color} strokeWidth="2" />
          <path d="M12 1.8V6.2M12 17.8V22.2M1.8 12H6.2M17.8 12H22.2" stroke="#fecdd3" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.8" fill={color} stroke="#ffffff" strokeWidth="1.1" />
        </>
      );
    case 'bladestorm':
      return (
        <>
          <circle cx="12" cy="12" r="7.6" fill={`${color}26`} stroke={color} strokeWidth="1.8" strokeDasharray="3.4 2" />
          <path d="M4 20L19.6 4.4M20 20L4.4 4.4" stroke="#f5d0fe" strokeWidth="2.7" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.6" fill={color} stroke="#ffffff" strokeWidth="1.1" />
        </>
      );
    case 'laser':
      return (
        <>
          <path d="M2.6 19.8L18.8 5" stroke={color} strokeWidth="4.2" strokeLinecap="round" opacity="0.55" />
          <path d="M2.6 19.8L18.8 5" stroke="#e0f2fe" strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="18.8" cy="5" r="3.4" fill="#ffffff" stroke={color} strokeWidth="1.6" />
          <path d="M4 13L10 19" stroke="#bae6fd" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'missile':
      return (
        <>
          <path d="M3.2 20.8L7.6 16.4" stroke="#fde047" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M14 3.5L20.5 3.5L20.5 10L11 19.5L4.5 13L14 3.5Z" fill={color} stroke="#fef08a" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="16.4" cy="7.6" r="1.7" fill="#ffffff" />
        </>
      );
    case 'march':
      return (
        <>
          <path d="M6.8 11.5V16M17.2 11.5V16" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
          <rect x="3.4" y="5.2" width="6.8" height="6.8" rx="1.4" fill={color} stroke="#fef08a" strokeWidth="1.3" />
          <rect x="13.8" y="5.2" width="6.8" height="6.8" rx="1.4" fill={color} stroke="#fef08a" strokeWidth="1.3" />
          <rect x="8.6" y="13" width="6.8" height="6.8" rx="1.4" fill="#fbbf24" stroke="#ffffff" strokeWidth="1.3" />
        </>
      );
    case 'rearm':
      return (
        <>
          <path d="M3.6 12A8.4 8.4 0 0 1 19 7.4M20.4 12A8.4 8.4 0 0 1 5 16.6" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M19 3.4V8H14.4M5 20.6V16H9.6" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.8" fill="#e0f2fe" stroke={color} strokeWidth="1.2" />
        </>
      );
    case 'earth_stomp':
      return (
        <>
          <ellipse cx="12" cy="16.8" rx="8.8" ry="3.6" fill={`${color}66`} stroke="#fed7aa" strokeWidth="1.6" />
          <path d="M12 3.2V15.4M7.4 10.2L12 15.6L16.6 10.2" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'obsidian_shell':
      return (
        <>
          <polygon points="12,2.4 20.4,7.2 20.4,16.8 12,21.6 3.6,16.8 3.6,7.2" fill={`${color}aa`} stroke="#e2e8f0" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 2.4V12M20.4 7.2L12 12M3.6 7.2L12 12" stroke="#f8fafc" strokeWidth="1.6" opacity="0.85" />
          <circle cx="12" cy="12" r="2" fill="#fed7aa" />
        </>
      );
    case 'rock_fissure':
      return (
        <>
          <path d="M2.6 18.2L7 11.4L10.2 14.8L14 6.2L17.2 12.6L21.4 7.2" stroke="#fed7aa" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3.5 20.4H20.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'titan_rift':
      return (
        <>
          <ellipse cx="12" cy="12" rx="8.6" ry="4.4" fill={`${color}44`} stroke={color} strokeWidth="1.8" strokeDasharray="3.2 2" />
          <path d="M12 1.6L14.6 8.8L9.6 13L13 22.4" stroke="#fed7aa" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="1.8" fill="#ffffff" />
        </>
      );
    case 'poison_spit':
      return (
        <>
          <path d="M12 2.4C8.4 7.8 5.4 11 5.4 14.8A6.6 6.6 0 0 0 18.6 14.8C18.6 11 15.6 7.8 12 2.4Z" fill={`${color}cc`} stroke="#ecfccb" strokeWidth="1.6" />
          <circle cx="9.6" cy="13.8" r="1.7" fill="#f7fee7" />
          <circle cx="14.2" cy="15.8" r="1" fill="#d9f99d" />
        </>
      );
    case 'corrosive_spray':
      return (
        <>
          <circle cx="6.8" cy="15.4" r="2.8" fill={color} stroke="#ecfccb" strokeWidth="1.1" />
          <circle cx="13" cy="12" r="3.2" fill={color} stroke="#ecfccb" strokeWidth="1.2" />
          <circle cx="17.8" cy="7.2" r="2.3" fill="#d9f99d" stroke="#ffffff" strokeWidth="0.9" />
          <circle cx="17.2" cy="17" r="2" fill={color} opacity="0.85" />
        </>
      );
    case 'viper_reflex':
      return (
        <>
          <path d="M4.2 17.6C7.6 7.6 13.8 5.4 19.8 7.8" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M3.4 13.2L12 10.6L20.6 15.2" stroke="#ecfccb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'toxic_nova':
      return (
        <>
          <path d="M12 2V6.4M12 17.6V22M2 12H6.4M17.6 12H22M4.8 4.8L8 8M16 16L19.2 19.2M19.2 4.8L16 8M8 16L4.8 19.2" stroke="#d9f99d" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="4.8" fill={color} stroke="#f7fee7" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="1.8" fill="#ffffff" />
        </>
      );
    case 'time_rift':
      return (
        <>
          <circle cx="12" cy="12" r="8.4" fill={`${color}33`} stroke={color} strokeWidth="2" strokeDasharray="4 2" />
          <path d="M12 6.2V12L16.2 14.8" stroke="#f5d0fe" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="1.5" fill="#ffffff" />
        </>
      );
    case 'temporal_lock':
      return (
        <>
          <path d="M6.4 3.4H17.6L12 12L17.6 20.6H6.4L12 12L6.4 3.4Z" fill={`${color}aa`} stroke="#f5d0fe" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M8.8 18.6H15.2" stroke="#fae8ff" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'chronos_surge':
      return (
        <>
          <path d="M3.2 12H16.2M10.8 6.6L16.2 12L10.8 17.4" stroke={color} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="19" cy="12" r="2.6" fill="#fae8ff" stroke={color} strokeWidth="1.2" />
        </>
      );
    case 'stasis_collapse':
      return (
        <>
          <circle cx="12" cy="12" r="8.8" fill={`${color}33`} stroke={color} strokeWidth="2" />
          <circle cx="12" cy="12" r="4.6" fill={`${color}99`} stroke="#fae8ff" strokeWidth="1.7" />
          <path d="M12 1.8V5.4M12 18.6V22.2M1.8 12H5.4M18.6 12H22.2" stroke="#f5d0fe" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="12" r="1.7" fill="#ffffff" />
        </>
      );
    case 'chaos_bolt':
      return (
        <>
          <path d="M12 1.8L14.2 7.2M12 22.2L9.8 16.8M1.8 12L7.2 9.8M22.2 12L16.8 14.2" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="6.4" fill={color} stroke="#fef08a" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="2.5" fill="#ffffff" />
        </>
      );
    case 'reality_rift':
      return (
        <>
          <path d="M12 1.8L14.5 9L22.2 12L14.5 15L12 22.2L9.5 15L1.8 12L9.5 9L12 1.8Z" fill={`${color}bb`} stroke="#fef08a" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M3.6 3.6L20.4 20.4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'chaos_strike':
      return (
        <>
          <path d="M4.2 19.6L19.4 4.4" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M4.2 19.6L19.4 4.4" stroke="#fef08a" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M11 3.8L20 3.8L20 12.8" stroke="#fecaca" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 11.4C8.4 9.8 11.4 13 13.4 20.2" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'phantasm':
      return (
        <>
          <circle cx="6.6" cy="8.6" r="2.8" fill={`${color}88`} stroke="#fecaca" strokeWidth="1.3" />
          <circle cx="17.4" cy="8.6" r="2.8" fill={`${color}88`} stroke="#fecaca" strokeWidth="1.3" />
          <path d="M3 19.4C3 14.8 5 12.8 6.8 12.8M21 19.4C21 14.8 19 12.8 17.2 12.8" stroke="#fecaca" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="7.2" r="3.4" fill={color} stroke="#fef08a" strokeWidth="1.4" />
          <path d="M7.2 20.4C7.2 13.8 16.8 13.8 16.8 20.4Z" fill={color} stroke="#fef08a" strokeWidth="1.4" strokeLinejoin="round" />
        </>
      );
    case 'avalanche':
      return (
        <>
          <circle cx="6.2" cy="6.6" r="2.4" fill="#e2e8f0" stroke={color} strokeWidth="1.1" />
          <polygon points="4.2,19 8.8,9.8 14.2,12 13,20" fill={color} stroke="#e2e8f0" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="11.6,11.2 16.2,3.4 20.8,9 18.6,16.8 12,14.6" fill="#cbd5e1" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
        </>
      );
    case 'toss':
      return (
        <>
          <path d="M5 18.2C6.4 6.4 14.4 3.6 19.4 11.2" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M14.8 12L19.8 12L19.4 6.8" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="5.6" cy="18.2" r="3" fill="#cbd5e1" stroke={color} strokeWidth="1.3" />
        </>
      );
    case 'craggy_exterior':
    case 'tree_grab':
      return (
        <>
          <path d="M12 2.4L19.8 5.8V12.2C19.8 17 16.2 20.2 12 21.8C7.8 20.2 4.2 17 4.2 12.2V5.8L12 2.4Z" fill={`${color}bb`} stroke="#e2e8f0" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="12,5.8 16.4,10.6 12,17.2 7.6,10.6" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M12 5.8V17.2" stroke="#f1f5f9" strokeWidth="1" opacity="0.7" />
        </>
      );
    case 'grow':
      return (
        <>
          <path d="M4.2 19.6H19.8" stroke="#86efac" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 19.6V4.4M6.4 10.4L12 4L17.6 10.4" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 19.6V4.4M6.4 10.4L12 4L17.6 10.4" stroke="#dcfce7" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'mirror_image':
      return (
        <>
          <circle cx="5.4" cy="9.8" r="2.5" fill={`${color}77`} stroke="#cffafe" strokeWidth="1.3" />
          <circle cx="18.6" cy="9.8" r="2.5" fill={`${color}77`} stroke="#cffafe" strokeWidth="1.3" />
          <path d="M2.6 19.6C2.6 16 5.6 14.6 8 14.6M21.4 19.6C21.4 16 18.4 14.6 16 14.6" stroke="#a5f3fc" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="7.6" r="3.2" fill={color} stroke="#ffffff" strokeWidth="1.4" />
          <path d="M7.6 19.8C7.6 14 16.4 14 16.4 19.8Z" fill={color} stroke="#ecfeff" strokeWidth="1.4" strokeLinejoin="round" />
        </>
      );
    case 'ensnare':
      return (
        <>
          <circle cx="12" cy="12" r="8.4" fill={`${color}26`} stroke={color} strokeWidth="2" />
          <path d="M5.6 8.8L18.4 15.2M5.6 15.2L18.4 8.8M8.8 5.6L15.2 18.4M15.2 5.6L8.8 18.4" stroke="#a5f3fc" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2.1" fill="#ecfeff" />
        </>
      );
    case 'rip_tide':
      return (
        <>
          <path d="M2.4 13.6C5.6 7 9.8 7 12 11.6C14.2 16.2 18.4 16.2 21.6 9.6" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M2.4 19C5.6 14.4 9.8 14.4 12 16.8C14.2 19.2 18.4 19.2 21.6 14.6" stroke="#cffafe" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'song_of_siren':
      return (
        <>
          <circle cx="12" cy="12" r="8.6" fill={`${color}2e`} stroke={color} strokeWidth="1.8" strokeDasharray="3.4 2" />
          <path d="M9.6 16.2V7.2L16.8 5.2V14.2" stroke="#cffafe" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="8" cy="16.4" r="2.4" fill={color} stroke="#ffffff" strokeWidth="1.1" />
          <circle cx="15.2" cy="14.4" r="2.4" fill={color} stroke="#ffffff" strokeWidth="1.1" />
        </>
      );
    case 'activate_remnant':
      return (
        <>
          <path d="M4.6 17.6C7.8 9.8 13.2 5.6 20.4 4.8" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeDasharray="3.2 2.1" />
          <path d="M14.8 3.2L20.8 4.8L18.8 10.6" stroke="#fef08a" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5.6 11.6C4.4 14 4.6 16.8 6.4 18.4C8.2 20 11 20 12.2 17.8C13.2 15.6 11.4 13.2 9.6 11.6" fill={color} stroke="#fef08a" strokeWidth="1.3" />
        </>
      );
    case 'swarm_order':
      return (
        <>
          <circle cx="12" cy="10.8" r="3.6" fill={color} stroke="#fecdd3" strokeWidth="1.2" />
          <path d="M8.8 9.8L4 6.6M8.8 12L3.5 13.6M15.2 9.8L20 6.6M15.2 12L20.5 13.6M12 14.6V20.6M8.6 18L12 21L15.4 18" stroke="#ffe4e6" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'treant_order':
      return (
        <>
          <path d="M12 2.4L6.4 11H10.2L8 17.4H16L13.8 11H17.6L12 2.4Z" fill={color} stroke="#dcfce7" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M5.6 20.2H18.4M15 17.8L18.6 20.2L15 22.4" stroke="#86efac" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'static_discharge':
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={`${color}33`} stroke={color} strokeWidth="1.7" strokeDasharray="3.2 2" />
          <path d="M13.2 3.2L7.4 12.6H12.6L10.2 20.8L16.6 11H11.4L13.2 3.2Z" fill="#e0f2fe" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
        </>
      );
    case 'zhroliks_scepter':
      return (
        <>
          <path d="M4.2 19.8L15.4 8.6" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
          <path d="M4.2 19.8L15.4 8.6" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
          <polygon points="16.8,1.8 21.4,6.4 16.8,11 12.2,6.4" fill={color} stroke="#ecfeff" strokeWidth="1.5" />
          <circle cx="16.8" cy="6.4" r="1.9" fill="#fef08a" />
        </>
      );
    default:
      return (
        <>
          <circle cx="12" cy="12" r="8.2" fill={`${color}33`} stroke={color} strokeWidth="1.8" strokeDasharray="4 2" />
          <path d="M12 3.4L14.8 12L12 20.6L9.2 12L12 3.4Z" fill={color} stroke="#ffffff" strokeWidth="1.2" />
        </>
      );
  }
}

export const AbilityIcon: React.FC<{ id: string; color: string; className?: string }> = ({
  id,
  color,
  className = 'w-6 h-6',
}) => {
  const rawUid = React.useId();
  const paintedSrc = PAINTED_ABILITY_IMAGES[id];
  const isUnlearned = color === '#64748b';

  if (paintedSrc) {
    return (
      <span
        className={`relative inline-block overflow-hidden select-none bg-[#0a0c10] ${className}`}
        aria-hidden="true"
      >
        <img
          src={paintedSrc}
          alt=""
          draggable={false}
          className={`w-full h-full object-cover transition-[filter] duration-150 ${
            isUnlearned ? 'grayscale brightness-[0.54] contrast-[0.94]' : 'contrast-[1.02] saturate-[1.03]'
          }`}
        />
        {/* Subtle Dota-2-style inner vignette and beveled obsidian-bronze rim */}
        <span
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(0,0,0,0) 54%, rgba(0,0,0,0.62) 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(255,244,214,0.22), inset 0 -2px 3px rgba(0,0,0,0.65), inset 0 0 0 1px rgba(180,145,92,0.34)',
          }}
        />
        <span
          className="pointer-events-none absolute inset-x-0 top-0 h-[32%]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 100%)',
          }}
        />
      </span>
    );
  }

  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const bgId = `ab-bg-${uid}`;
  const glowId = `ab-glow-${uid}`;
  const mistId = `ab-mist-${uid}`;
  const vigId = `ab-vig-${uid}`;
  const sheenId = `ab-sheen-${uid}`;
  const glyph = renderAbilityGlyph(id, color);

  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.48" />
          <stop offset="44%" stopColor="#161b24" stopOpacity="1" />
          <stop offset="100%" stopColor="#050608" stopOpacity="1" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="46%" r="56%">
          <stop offset="0%" stopColor={color} stopOpacity="0.68" />
          <stop offset="42%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={mistId} cx="28%" cy="76%" r="48%">
          <stop offset="0%" stopColor="#f5d08a" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={vigId} cx="50%" cy="50%" r="72%">
          <stop offset="48%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.78" />
        </radialGradient>
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="70%" y2="100%">
          <stop offset="0%" stopColor="#fff7e2" stopOpacity="0.22" />
          <stop offset="34%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={`ab-sh-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="1.8" stdDeviation="1.3" floodColor="#000000" floodOpacity="0.86" />
        </filter>
      </defs>

      {/* Painterly dark-fantasy base & atmospheric bloom */}
      <rect x="0" y="0" width="48" height="48" fill={`url(#${bgId})`} />
      <rect x="0" y="0" width="48" height="48" fill={`url(#${glowId})`} />
      <rect x="0" y="0" width="48" height="48" fill={`url(#${mistId})`} />

      {/* Subtle arcane halo ring behind glyph */}
      <circle cx="24" cy="24" r="18" stroke={color} strokeWidth="0.9" strokeOpacity="0.32" />
      <circle cx="24" cy="24" r="13.8" stroke="#fef3c7" strokeWidth="0.55" strokeOpacity="0.14" strokeDasharray="3.2 2.8" />

      {/* Main layered ability artwork with deep drop shadow */}
      <g transform="translate(6, 6) scale(1.5)" filter={`url(#ab-sh-${uid})`}>
        {glyph}
      </g>

      {/* Soft diagonal top crystal sheen */}
      <polygon points="0,0 48,0 0,32" fill={`url(#${sheenId})`} />

      {/* Deep corner vignette */}
      <rect x="0" y="0" width="48" height="48" fill={`url(#${vigId})`} />

      {/* Crisp obsidian-bronze beveled rim matching Dota 2 frame */}
      <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="1.2" stroke={isUnlearned ? '#64748b' : '#b4915c'} strokeOpacity="0.46" strokeWidth="1" />
      <path d="M1.5 46.5V1.5H46.5" stroke="#fff4d6" strokeOpacity="0.18" strokeWidth="0.9" fill="none" />
      <path d="M46.5 1.5V46.5H1.5" stroke="#000000" strokeOpacity="0.62" strokeWidth="1.2" fill="none" />
    </svg>
  );
};

export const ItemIcon: React.FC<{ id: string; color: string; className?: string }> = ({
  id,
  color,
  className = 'w-5 h-5',
}) => {
  switch (id) {
    case 'tango':
    case 'tango_wisp':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 3C7 5 5 11 7 17C9 20 15 20 17 17C19 11 17 5 12 3Z" fill={`${color}55`} stroke={color} strokeWidth="2" />
          <circle cx="10" cy="11" r="1.8" fill="#bbf7d0" />
          <circle cx="14.2" cy="13.5" r="1.4" fill="#bbf7d0" />
        </svg>
      );
    case 'salve':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M9 4H15V7L18 11V19H6V11L9 7V4Z" fill={`${color}55`} stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <path d="M12 11V17M9 14H15" stroke="#dcfce7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'klyarik':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M10 3H14V8L17.5 14V20H6.5V14L10 8V3Z" fill={`${color}55`} stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="12" cy="15" r="2.2" fill="#e0e7ff" />
        </svg>
      );
    case 'tp_scroll':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="6" y="4" width="12" height="16" rx="2" fill={`${color}44`} stroke={color} strokeWidth="2" />
          <path d="M9 9H15M9 13H15M9 16H13" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'observer_ward':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 13V21M9 21H15" stroke="#a16207" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M3 9.5C5.5 5.2 8.7 3.5 12 3.5C15.3 3.5 18.5 5.2 21 9.5C18.5 13.8 15.3 15.5 12 15.5C8.7 15.5 5.5 13.8 3 9.5Z" fill={`${color}44`} stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="12" cy="9.5" r="2.7" fill={color} />
          <circle cx="12" cy="9.5" r="1.2" fill="#1c1917" />
        </svg>
      );
    case 'sentry_ward':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 13V21M9 21H15" stroke="#1e3a8a" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M3 9.5C5.5 5.2 8.7 3.5 12 3.5C15.3 3.5 18.5 5.2 21 9.5C18.5 13.8 15.3 15.5 12 15.5C8.7 15.5 5.5 13.8 3 9.5Z" fill={`${color}44`} stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="12" cy="9.5" r="2.7" fill="#0ea5e9" />
          <circle cx="12" cy="9.5" r="1.2" fill="#f0f9ff" />
        </svg>
      );
    case 'smoke_of_deceit':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 15C4.8 15 3.5 13.4 3.5 11.5C3.5 9.6 5 8 7 8C7.6 5.6 9.6 4 12 4C14.7 4 16.9 6 17.2 8.6C19.1 8.8 20.5 10.3 20.5 12.2C20.5 14.2 18.9 15.8 16.8 15.8H7Z" fill={`${color}38`} stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M7 19C9 17.6 15 17.6 17 19" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="10.5" cy="11" r="1.4" fill="#e2e8f0" opacity="0.8" />
        </svg>
      );
    case 'stick':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L16 8" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="17.5" cy="6.5" r="3" fill="#fef08a" stroke={color} strokeWidth="1.6" />
        </svg>
      );
    case 'bottle':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M9 3H15V6.5L17.5 10V19.5C17.5 20.3 16.8 21 16 21H8C7.2 21 6.5 20.3 6.5 19.5V10L9 6.5V3Z" fill={`${color}44`} stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <path d="M7.5 13H16.5V19H7.5V13Z" fill={color} opacity="0.65" />
        </svg>
      );
    case 'boots':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M8 5H13V13L19 16V19H6V14L8 12V5Z" fill={color} />
        </svg>
      );
    case 'traveler_boots':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 4H12V12L19 15.5V19H5V13.5L7 11.5V4Z" fill={color} stroke="#fef08a" strokeWidth="1.4" />
          <path d="M14 5L19 7L15 9" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'tranquil_boots':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 5H12V12.5L19 15.5V19H5V13.5L7 11.5V5Z" fill={color} stroke="#bbf7d0" strokeWidth="1.3" />
          <path d="M14 4C17.5 4 19.5 6 19.5 9C16.5 9 14 7.5 14 4Z" fill="#4ade80" stroke="#dcfce7" strokeWidth="1" />
        </svg>
      );
    case 'arcane_boots':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 5H12V12.5L19 15.5V19H5V13.5L7 11.5V5Z" fill={color} stroke="#bae6fd" strokeWidth="1.3" />
          <circle cx="16.5" cy="7.5" r="3" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.1" />
          <path d="M16.5 5.8V9.2M14.8 7.5H18.2" stroke="#e0f2fe" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'power_treads':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6.5 5H12V12.5L19 15.5V19H5V13.5L6.5 11.5V5Z" fill={color} stroke="#fde68a" strokeWidth="1.3" />
          <rect x="6" y="13.5" width="12.5" height="2.2" fill="#fde047" opacity="0.9" />
          <circle cx="16.5" cy="7.5" r="2.6" fill="#f97316" stroke="#fef3c7" strokeWidth="1" />
        </svg>
      );
    case 'phase_boots':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 5H12V12.5L19 15.5V19H5V13.5L7 11.5V5Z" fill={color} stroke="#e9d5ff" strokeWidth="1.3" />
          <path d="M13.5 6.5H19.5M14.5 9.5H20" stroke="#e9d5ff" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M4 9H6" stroke="#c084fc" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'solik_dagger':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M19 4L9 14M6 17L4 19M8 12L12 16" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="17" cy="7" r="2.2" fill="#e0f2fe" />
        </svg>
      );
    case 'force_stick':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L19 5M14 5H19V10" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 11L13 18" stroke="#bae6fd" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'magic_breaker':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 2.5L20 6V12C20 16.5 16.5 20 12 21.5C7.5 20 4 16.5 4 12V6L12 2.5Z" fill={`${color}55`} stroke={color} strokeWidth="2.2" />
          <path d="M8 12H16M12 8V16" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'aether_scythe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 20L15 5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M15 5C19 5 20 8.5 18 11.5C15.5 9.5 13.5 8 11 8" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="15" cy="5.5" r="2" fill="#f5d0fe" />
        </svg>
      );
    case 'orchid_malevolence':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L15.5 8.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M15.5 8.5C13 5.5 14 3 17 3.5C17.5 6.5 20.5 7 20.5 10C18 11.5 16.5 10 15.5 8.5Z" fill="#e879f9" stroke="#f5d0fe" strokeWidth="1.2" />
          <circle cx="15.5" cy="8.5" r="1.8" fill="#fdf4ff" />
        </svg>
      );
    case 'necronomicon_1':
    case 'necronomicon_2':
    case 'necronomicon_3': {
      const lvl = id === 'necronomicon_3' ? 3 : id === 'necronomicon_2' ? 2 : 1;
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="5" y="3.5" width="14" height="17" rx="2" fill={`${color}55`} stroke={color} strokeWidth="2" />
          <path d="M8.5 3.5V20.5" stroke="#fef3c7" strokeWidth="1.3" opacity="0.65" />
          <path d="M13 8.5L15.5 12L13 15.5L10.5 12Z" fill={lvl === 3 ? '#fef08a' : lvl === 2 ? '#fdba74' : '#fbbf24'} />
          <text x="16.5" y="19" textAnchor="middle" fill="#fff" fontSize="6.5" fontWeight="800">
            {lvl}
          </text>
        </svg>
      );
    }
    case 'magic_armor':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 6L12 3L18 6V14L12 20L6 14V6Z" fill={`${color}44`} stroke={color} strokeWidth="2" />
          <circle cx="12" cy="11.5" r="3.2" stroke="#bae6fd" strokeWidth="1.8" />
        </svg>
      );
    case 'phantom_wand':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 19L16 9" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2 2" />
          <circle cx="16.5" cy="7.5" r="3.5" fill={`${color}55`} stroke={color} strokeWidth="1.8" />
        </svg>
      );
    case 'ethereal_scepter':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 20L16 9" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="17,3 21,7 17,11 13,7" fill={`${color}66`} stroke="#d1fae5" strokeWidth="1.6" />
        </svg>
      );
    case 'ring_of_regrowth':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="6.5" stroke={color} strokeWidth="3" />
          <circle cx="12" cy="6" r="2" fill="#bbf7d0" />
        </svg>
      );
    case 'staff_of_wit':
    case 'mystic_staff':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 20L16 6" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="17" cy="5.5" r="2.8" fill={color} />
        </svg>
      );
    case 'ogre_axe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 20L18 8" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 4C16 4 19 6 20 10L14 11L12 4Z" fill={color} />
        </svg>
      );
    case 'mithril_blade':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L19 5M14 5H19V10" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'platemail':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 6L9 4H15L18 6V17L12 20L6 17V6Z" fill={`${color}55`} stroke={color} strokeWidth="2" />
        </svg>
      );
    case 'void_stone':
    case 'ultimate_orb':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="7" fill={`${color}44`} stroke={color} strokeWidth="2" />
          <circle cx="10" cy="10" r="2" fill="#e0e7ff" />
        </svg>
      );
    case 'eagle_horn':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 17C8 8 14 5 20 7C17 12 13 15 9 18L5 17Z" fill={`${color}55`} stroke={color} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'mana_mask':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 8C5 5.5 8 4 12 4C16 4 19 5.5 19 8V13C19 17 15.5 20 12 21C8.5 20 5 17 5 13V8Z" fill={`${color}44`} stroke={color} strokeWidth="2" />
          <circle cx="9.2" cy="11.2" r="1.4" fill="#bae6fd" />
          <circle cx="14.8" cy="11.2" r="1.4" fill="#bae6fd" />
        </svg>
      );
    case 'soul_eater':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="7" stroke={color} strokeWidth="2.4" fill={`${color}22`} />
          <path d="M12 6C10 9 8.5 11 8.5 13.5A3.5 3.5 0 0 0 15.5 13.5C15.5 11 14 9 12 6Z" fill="#7dd3fc" stroke="#f0f9ff" strokeWidth="1.2" />
        </svg>
      );
    case 'bracer':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="6" y="7" width="12" height="10" rx="2.5" fill={`${color}44`} stroke={color} strokeWidth="2.2" />
          <path d="M6 12H18" stroke="#fecaca" strokeWidth="1.8" />
        </svg>
      );
    case 'wraith_band':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="6.8" stroke={color} strokeWidth="2.4" fill={`${color}22`} />
          <path d="M9 12L12 8.5L15 12L12 15.5L9 12Z" fill="#a7f3d0" />
        </svg>
      );
    case 'null_talisman':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <polygon points="12,3 20,12 12,21 4,12" fill={`${color}33`} stroke={color} strokeWidth="2" />
          <circle cx="12" cy="12" r="2.8" fill="#bae6fd" />
        </svg>
      );
    case 'magic_wand':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L15 9" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M17 3L18.2 6.2L21.5 7.5L18.2 8.8L17 12L15.8 8.8L12.5 7.5L15.8 6.2L17 3Z" fill="#fef08a" stroke={color} strokeWidth="1.2" />
        </svg>
      );
    case 'iron_branch':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 19L15 9M11 13L18 11M9 15L8 8" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'circlet':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <ellipse cx="12" cy="13" rx="7.5" ry="4.5" stroke={color} strokeWidth="2.2" />
          <path d="M9 9.5L12 5.5L15 9.5" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'gauntlets':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="6" y="7" width="12" height="11" rx="2" fill={`${color}55`} stroke={color} strokeWidth="2" />
          <path d="M9 7V5M12 7V4.5M15 7V5" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'slippers':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 16C5 13 8 11 12 11L19 14V18H5V16Z" fill={`${color}55`} stroke={color} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'mantle':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 6L12 4L18 6L20 19H4L6 6Z" fill={`${color}44`} stroke={color} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'quelling_blade':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 20L15 9" stroke="#d6d3d1" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M11 6C15 5 19 7 19 12L13 13L11 6Z" fill={color} stroke="#fef08a" strokeWidth="1.2" />
        </svg>
      );
    case 'ring_of_protection':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="6.5" stroke={color} strokeWidth="3" />
          <path d="M12 6V12" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'blades_of_attack':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L15 5L19 9L8 19H5Z" fill={`${color}55`} stroke={color} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'gloves_of_haste':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 18V11C7 9.5 8.2 8.5 9.5 8.5V6M12 8.5V5M14.5 9V6.5M17 11V18H7" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill={`${color}33`} />
        </svg>
      );
    case 'chainmail':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 5H18V14L12 20L6 14V5Z" fill={`${color}33`} stroke={color} strokeWidth="2" />
          <path d="M6 10H18M6 14H18M10 5V18M14 5V18" stroke={color} strokeWidth="1.2" opacity="0.7" />
        </svg>
      );
    case 'dagon_1':
    case 'dagon_2':
    case 'dagon_3':
    case 'dagon_4':
    case 'dagon_5':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L14 10" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 3L12 9H16L14 15L21 7H17L19 3H16Z" fill="#fef08a" stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
    case 'quarterstaff':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L19 5" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M7 13L11 17M13 7L17 11" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'morbid_mask':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 9C5 5.5 8 4 12 4C16 4 19 5.5 19 9V14C19 17.5 15.5 20 12 20C8.5 20 5 17.5 5 14V9Z" fill={`${color}35`} stroke={color} strokeWidth="1.9" />
          <path d="M8.5 10.5L10.5 12M15.5 10.5L13.5 12M9 15.5H15" stroke="#fecaca" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'blade_of_alacrity':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M18 4L8 14L10 16L20 6L18 4Z" fill={`${color}44`} stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6 12L12 18M4 20L8 16" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'robe_of_the_magi':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M8 4L12 7L16 4L20 9L17 11V20H7V11L4 9L8 4Z" fill={`${color}33`} stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 7V20" stroke="#bae6fd" strokeWidth="1.3" opacity="0.7" />
        </svg>
      );
    case 'broadsword':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M17 3L19 5L10 14L8 12L17 3Z" fill={`${color}44`} stroke={color} strokeWidth="1.8" />
          <path d="M6 11L13 18M5 19L8.5 15.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'claymore':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M19 3L9 13L11 15L21 5L19 3Z" fill={`${color}55`} stroke={color} strokeWidth="1.7" />
          <path d="M6 10L14 18M4 20L9 15" stroke="#e2e8f0" strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="4.5" cy="19.5" r="1.2" fill={color} />
        </svg>
      );
    case 'javelin':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M4 20L17 7" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M20 4L13 6L18 11L20 4Z" fill={color} />
        </svg>
      );
    case 'perseverance':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="13" r="6.5" stroke={color} strokeWidth="2.2" fill={`${color}22`} />
          <path d="M12 3.5L14.5 7H9.5L12 3.5Z" fill="#fde047" />
        </svg>
      );
    case 'talisman_of_evasion':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 3L19 12L12 21L5 12L12 3Z" fill={`${color}35`} stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M8.5 12C10 9.5 14 9.5 15.5 12C14 14.5 10 14.5 8.5 12Z" stroke="#a7f3d0" strokeWidth="1.5" />
        </svg>
      );
    case 'hyperstone':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <polygon points="12,3 20,9 17,20 7,20 4,9" fill={`${color}35`} stroke={color} strokeWidth="1.9" />
          <path d="M12 3V20M4 9H20" stroke="#cffafe" strokeWidth="1.3" opacity="0.7" />
        </svg>
      );
    case 'demon_edge':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M19 3C16 4 12 7 9 12L12 15C17 12 20 8 21 5L19 3Z" fill={`${color}66`} stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7 11L13 17M4 20L9 15" stroke="#bbf7d0" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'mask_of_madness':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 9C5 5 8 3.5 12 3.5C16 3.5 19 5 19 9V14C19 18 15.5 20.5 12 20.5C8.5 20.5 5 18 5 14V9Z" fill="#7f1d1d" stroke={color} strokeWidth="2" />
          <circle cx="9.5" cy="11" r="1.4" fill="#fde047" />
          <circle cx="14.5" cy="11" r="1.4" fill="#fde047" />
          <path d="M8.5 16C10 14.5 14 14.5 15.5 16" stroke="#fca5a5" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'crystalys':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M18 3L21 6L11 16L8 13L18 3Z" fill={`${color}55`} stroke={color} strokeWidth="1.9" />
          <path d="M6 12L12 18M4 20L8 16" stroke="#fecdd3" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M14 5L19 10" stroke="#fef2f2" strokeWidth="1.4" />
        </svg>
      );
    case 'maelstrom':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="6" y="4" width="12" height="7" rx="1.5" fill={`${color}44`} stroke={color} strokeWidth="1.9" />
          <path d="M12 11V20" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 11L13.5 15H16.5L14 19" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'mjollnir':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="4" y="3.5" width="16" height="8" rx="2" fill={`${color}55`} stroke={color} strokeWidth="2" />
          <path d="M12 11.5V20.5" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M8 5L6 8H9L7 11M17 5L15 8H18L16 11" stroke="#fef08a" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'skull_basher':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="15" cy="9" r="5" fill={`${color}44`} stroke={color} strokeWidth="2" />
          <path d="M4 20L11 13" stroke="#e2e8f0" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M15 3V5M21 9H19M19.2 4.8L17.8 6.2" stroke="#fca5a5" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'diffusal_blade':
    case 'diffusal_blade_2':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M19 4C14 5 9 9 7 15L9 17C15 15 19 10 20 5L19 4Z" fill={`${color}55`} stroke={color} strokeWidth="1.9" />
          <path d="M4 20L8 16" stroke="#c7d2fe" strokeWidth="2.4" strokeLinecap="round" />
          {id === 'diffusal_blade_2' && <circle cx="15" cy="9" r="2" fill="#e0e7ff" />}
        </svg>
      );
    case 'desolator':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 20L17 5" stroke="#450a0a" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M17 5C12 4 7 6 5 11C9 9 13 9 16 12L17 5Z" fill={color} stroke="#fecaca" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'battle_fury':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L16 8" stroke="#fef3c7" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M13 4C18 4 21 8 19 13C17 11 14 10 11 10L13 4Z" fill={`${color}77`} stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M11 10C9 8 8 6 9 4" stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'monkey_king_bar':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M4 20L20 4" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M6 15L9 18M15 6L18 9" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'daedalus':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 15C5 8 11 4 19 4C19 12 15 18 8 19" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M6 18L19 5" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 12L15 15M9 9L12 12" stroke="#fca5a5" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 12C9 6 3 5 4 11C4.5 14 8 15 12 12Z" fill={`${color}55`} stroke={color} strokeWidth="1.7" />
          <path d="M12 12C15 6 21 5 20 11C19.5 14 16 15 12 12Z" fill={`${color}55`} stroke={color} strokeWidth="1.7" />
          <path d="M12 12C9.5 14 6 16 7.5 19.5C9.5 20.5 11.5 17 12 12Z" fill={`${color}44`} stroke={color} strokeWidth="1.5" />
          <path d="M12 12C14.5 14 18 16 16.5 19.5C14.5 20.5 12.5 17 12 12Z" fill={`${color}44`} stroke={color} strokeWidth="1.5" />
          <path d="M12 5V18" stroke="#ecfdf5" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'satanic':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 10C4 6 6 3 9 5L12 8L15 5C18 3 20 6 19 10L16 18L12 21L8 18L5 10Z" fill="#7f1d1d" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M9 12L11 13.5M15 12L13 13.5" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'point_booster':
    case 'vitality_booster':
    case 'energy_booster':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="7.5" fill={`${color}44`} stroke={color} strokeWidth="2.1" />
          <circle cx="12" cy="12" r="3.4" fill={color} />
          <circle cx="10" cy="9.8" r="1.2" fill="#f8fafc" />
        </svg>
      );
    case 'soul_booster':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="8" fill="#3b0764" stroke={color} strokeWidth="2" />
          <circle cx="12" cy="8.5" r="2.2" fill="#38bdf8" />
          <circle cx="9" cy="14" r="2.2" fill="#ef4444" />
          <circle cx="15" cy="14" r="2.2" fill="#c084fc" />
        </svg>
      );
    case 'bloodstone':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <polygon points="12,2.5 19,8.5 16.5,20 7.5,20 5,8.5" fill="#7f1d1d" stroke="#f87171" strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="12,5.5 15.5,10 12,17.5 8.5,10" fill="#ef4444" />
          <path d="M12 7L13.5 10L12 13L10.5 10Z" fill="#fecaca" />
        </svg>
      );
    case 'octarine_core':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <polygon points="12,2.5 19,6.5 21,12 19,17.5 12,21.5 5,17.5 3,12 5,6.5" fill="#2e1065" stroke="#c084fc" strokeWidth="1.9" />
          <polygon points="12,6 16.5,12 12,18 7.5,12" fill="#a855f7" stroke="#f5d0fe" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="2" fill="#ffffff" />
        </svg>
      );
    case 'faerie_fire':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 3C9.5 7 6.5 9.5 6.5 14C6.5 17.5 9 20.5 12 20.5C15 20.5 17.5 17.5 17.5 14C17.5 10 14.5 7.5 12 3Z" fill={`${color}55`} stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M12 9.5C10.8 11.5 9.6 12.8 9.6 14.7C9.6 16.3 10.7 17.5 12 17.5C13.3 17.5 14.4 16.3 14.4 14.7C14.4 12.8 13.2 11.5 12 9.5Z" fill="#fbcfe8" />
        </svg>
      );
    case 'mango':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M14 4C16.5 4.5 18 6 18 7.5C15.8 7.8 14.5 7.2 13.5 6" stroke="#4ade80" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M13 6.5C8.5 6.5 5 10 5.5 14.5C6 18.5 9 20.5 12.5 19.8C16.5 19 19 15 18.5 11C18.2 8.3 16 6.5 13 6.5Z" fill="#ea580c" stroke={color} strokeWidth="1.8" />
          <circle cx="10.5" cy="11.5" r="2" fill="#fde047" fillOpacity="0.65" />
        </svg>
      );
    case 'stout_shield':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 3L19 6V12C19 16.4 16 19.8 12 21.5C8 19.8 5 16.4 5 12V6L12 3Z" fill="#57534e" stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3" fill="#d6d3d1" stroke="#44403c" strokeWidth="1.2" />
          <path d="M12 5V9M12 15V19M7.5 12H9M15 12H16.5" stroke="#a8a29e" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'blight_stone':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <polygon points="12,3 18.5,8 17,17 12,21 7,17 5.5,8" fill="#4c0519" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M12 6.5L15 11L12 17L9 11L12 6.5Z" fill="#fb7185" fillOpacity="0.85" />
        </svg>
      );
    case 'cloak':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M8 5C8 3.8 10 3 12 3C14 3 16 3.8 16 5L20 19L12 17.5L4 19L8 5Z" fill="#312e81" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 3V17.5" stroke="#a5b4fc" strokeWidth="1.3" strokeOpacity="0.7" />
        </svg>
      );
    case 'tome_of_knowledge':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5.5 4.5H16.5C17.6 4.5 18.5 5.4 18.5 6.5V19.5H7.5C6.4 19.5 5.5 18.6 5.5 17.5V4.5Z" fill="#581c87" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M5.5 16.5C5.5 15.6 6.2 15 7.2 15H18.5" stroke="#f5d0fe" strokeWidth="1.5" />
          <circle cx="12.5" cy="9.8" r="2.3" fill="#fde047" />
        </svg>
      );
    case 'ring_of_basilius':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="13" r="6.2" stroke={color} strokeWidth="2.4" fill="none" />
          <polygon points="12,3.5 15,7.2 12,9.8 9,7.2" fill="#7dd3fc" stroke="#e0f2fe" strokeWidth="1.2" />
        </svg>
      );
    case 'ring_of_aquila':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="13.5" r="6" stroke={color} strokeWidth="2.4" fill="#0f766e33" />
          <path d="M6.5 9L12 3.5L17.5 9L12 10.5L6.5 9Z" fill="#5eead4" stroke="#f0fdfa" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
    case 'iron_talon':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 19L12.5 11.5" stroke="#d97706" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M9.5 6.5C13 4.5 18 5.5 19.5 10C17.5 11.5 14.5 12 12.5 11.5L9.5 6.5Z" fill="#3f6212" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M16.5 7.5L18.8 11.5" stroke="#bef264" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'medallion_of_courage':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M9 3.5L12 8.5L15 3.5" stroke="#cbd5e1" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="12" cy="14" r="6.2" fill="#78350f" stroke={color} strokeWidth="2.1" />
          <polygon points="12,9.8 13.6,12.8 16.8,14 13.6,15.2 12,18.2 10.4,15.2 7.2,14 10.4,12.8" fill="#fef08a" />
        </svg>
      );
    case 'hood_of_defiance':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 3C7.2 3 4.5 7.2 4.5 13V19L12 21L19.5 19V13C19.5 7.2 16.8 3 12 3Z" fill="#14532d" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M12 6.5C9.2 6.5 7.8 9.2 7.8 12.5C7.8 15 9.6 16.8 12 16.8C14.4 16.8 16.2 15 16.2 12.5C16.2 9.2 14.8 6.5 12 6.5Z" fill="#052e16" stroke="#86efac" strokeWidth="1.3" />
        </svg>
      );
    case 'yasha':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19C8 11 12 7 19.5 4.5C17 11.5 13 15.5 7 19.5L5 19Z" fill={`${color}66`} stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6.5 17.5L16.5 7.5" stroke="#d1fae5" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'kaya':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19C8 11 12 7 19.5 4.5C17 11.5 13 15.5 7 19.5L5 19Z" fill={`${color}66`} stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6.5 17.5L16.5 7.5" stroke="#e0f2fe" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="16.5" cy="7.5" r="1.8" fill="#bae6fd" />
        </svg>
      );
    case 'zhroliks_scepter':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M4.5 19.5L14.5 9.5" stroke="#0891b2" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="16,2.5 21,7.5 16,12.5 11,7.5" fill={`${color}77`} stroke="#ecfeff" strokeWidth="1.6" />
          <circle cx="16" cy="7.5" r="2.2" fill="#fde047" />
        </svg>
      );
    case 'eye_of_skadi':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="8" fill="#082f49" stroke={color} strokeWidth="2" />
          <path d="M5.5 12C7.5 8.5 10 7.2 12 7.2C14 7.2 16.5 8.5 18.5 12C16.5 15.5 14 16.8 12 16.8C10 16.8 7.5 15.5 5.5 12Z" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.3" />
          <circle cx="12" cy="12" r="2.5" fill="#020617" stroke="#bae6fd" strokeWidth="1.1" />
        </svg>
      );
    case 'manta_style':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 4L20 12L12 16L4 12L12 4Z" fill={`${color}44`} stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6 16L12 19L18 16M12 4V21" stroke="#cffafe" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'heart_of_tarrasque':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 20.5C6.5 16.5 3.5 13 3.5 9C3.5 6.2 5.7 4 8.4 4C10 4 11.4 4.8 12 6C12.6 4.8 14 4 15.6 4C18.3 4 20.5 6.2 20.5 9C20.5 13 17.5 16.5 12 20.5Z" fill="#7f1d1d" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M8.5 9.5L10.5 13L13 8L15 11" stroke="#fecaca" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'shivas_guard':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 3L19.5 6.5V12.5C19.5 16.8 16.2 19.8 12 21.5C7.8 19.8 4.5 16.8 4.5 12.5V6.5L12 3Z" fill="#0c4a6e" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M12 6.5V17.5M7.5 12H16.5M9 9L15 15M15 9L9 15" stroke="#e0f2fe" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'abyssal_blade':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L19 5M13.5 4.5L19.5 4.5L19.5 10.5" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 12L12 18" stroke="#fda4af" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="8" cy="16" r="2" fill="#e11d48" />
        </svg>
      );
    case 'savins_offering':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="8" fill="#1e293b" stroke={color} strokeWidth="1.9" />
          <path d="M12 6.5L14.8 11.2L19 12L14.8 12.8L12 17.5L9.2 12.8L5 12L9.2 11.2L12 6.5Z" fill="#fde047" opacity="0.9" />
          <circle cx="12" cy="12" r="2.2" fill="#b45309" />
        </svg>
      );
    case 'urn_of_shadows':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M8.5 5H15.5L14 8C16.5 9.2 17.5 12 17 15C16.6 17.5 14.8 19.5 12 19.5C9.2 19.5 7.4 17.5 7 15C6.5 12 7.5 9.2 10 8L8.5 5Z" fill="#14532d" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="13.5" r="2.4" fill="#86efac" />
          <path d="M9 4.5H15" stroke="#bbf7d0" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'blade_mail':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6.5 6L12 4L17.5 6L19 13L12 20L5 13L6.5 6Z" fill="#3f3f46" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M5 10L2.5 8M19 10L21.5 8M6.5 14L4 15.5M17.5 14L20 15.5M12 4V1.8" stroke="#fca5a5" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M12 8V15M9 11.5H15" stroke="#f87171" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'desolyasha':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M4.5 19.5L18.5 5.5" stroke="#f43f5e" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M11 4.5L19.5 4.5L19.5 13" stroke="#10b981" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7 13L11 17" stroke="#fb7185" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="15" cy="9" r="2.1" fill="#34d399" />
        </svg>
      );
    case 'refresher_orb':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="7.8" fill="#064e3b" stroke={color} strokeWidth="1.9" />
          <path d="M15.8 9.2A4.8 4.8 0 1 0 16.5 13.5" stroke="#bbf7d0" strokeWidth="2" strokeLinecap="round" />
          <path d="M16.2 6.8V9.6H13.4" stroke="#bbf7d0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'aether_lens':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="7.5" fill="#1e1b4b" stroke={color} strokeWidth="1.9" />
          <circle cx="12" cy="12" r="3.8" fill="#38bdf8" opacity="0.85" />
          <circle cx="10.6" cy="10.4" r="1.2" fill="#e0f2fe" />
        </svg>
      );
    case 'aether_kaya':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 3L19.5 12L12 21L4.5 12L12 3Z" fill="#312e81" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3.4" fill="#38bdf8" stroke="#c7d2fe" strokeWidth="1.2" />
          <path d="M12 5.5V7.5M12 16.5V18.5M6.5 12H8M16 12H17.5" stroke="#e0e7ff" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'wind_lace':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 14C8 8 14 7 19 10C15 11 13 13 12 17C10 15 7.5 14 5 14Z" fill={`${color}55`} stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7 18H17M9 20.5H14.5" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'euls_scepter':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 19L15.5 7" stroke="#b45309" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="16.8" cy="5.8" r="2.8" fill="#bae6fd" stroke={color} strokeWidth="1.6" />
          <path d="M7 9.5C9.5 8 12.5 8 15 9.5M8.5 12.5C10.5 11.4 13 11.4 14.8 12.5" stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'hand_of_midas':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 14V9.5C7 8.4 8.2 8.4 8.2 9.5V12M8.2 12V6.5C8.2 5.4 9.8 5.4 9.8 6.5V11.5M9.8 11.5V5.5C9.8 4.4 11.4 4.4 11.4 5.5V11.5M11.4 11.5V6.8C11.4 5.8 13 5.8 13 6.8V12.5L15.2 11.2C16.2 10.7 17 11.8 16.2 12.8L13.5 17C12.5 18.6 10.8 19.5 9 19.5C7.6 19.5 7 18.2 7 16.8V14Z" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="17.5" cy="6.5" r="2.1" fill="#fde047" />
        </svg>
      );
    case 'radiance':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="5" fill="#fef08a" opacity="0.35" />
          <path d="M12 2V6M12 18V22M2 12H6M18 12H22M4.9 4.9L7.8 7.8M16.2 16.2L19.1 19.1M19.1 4.9L16.2 7.8M7.8 16.2L4.9 19.1" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M7.5 16.5L16.5 7.5" stroke="#fff7ed" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M13 7H17V11" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'armlet':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 18C5.5 15 5.5 9.5 8.5 6.5C10.5 4.5 14 4.5 16.5 6.5C19 8.5 19 14.5 17 18L12 19.5L7 18Z" fill="#7f1d1d" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M9.5 10.5C10.5 8.5 13.5 8.5 14.5 10.5C14 13.5 12 15.5 12 15.5C12 15.5 10 13.5 9.5 10.5Z" fill="#fca5a5" stroke="#fecaca" strokeWidth="1.1" />
          <path d="M6.5 11.5H17.5" stroke="#ef4444" strokeWidth="1.5" />
        </svg>
      );
    case 'sabatons_of_mordiggian':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M8 4H14.5L15.5 12.5L20 15.5V19H5.5V14.5L8 11.5V4Z" fill="#881337" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M8.5 8H14.5M7 15.5H18.5" stroke="#fda4af" strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="11.5,9.5 13.5,12 11.5,14.5 9.5,12" fill="#fde047" />
        </svg>
      );
    case 'nullifier':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="7.5" fill="#3b0764" stroke={color} strokeWidth="2" />
          <path d="M7.5 16.5L16.5 7.5M8.5 7.5L15.5 16.5" stroke="#f5d0fe" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.2" fill="#e879f9" />
        </svg>
      );
    case 'witch_blade':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L18.5 5.5" stroke="#064e3b" strokeWidth="4" strokeLinecap="round" />
          <path d="M5.5 18.5L18.5 5.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12.5 5.5L19 5L18.5 11.5" stroke="#6ee7b7" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="16.5" cy="15.5" r="2.1" fill="#34d399" />
          <path d="M7.5 13L11 16.5" stroke="#a7f3d0" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'heavens_halberd':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19.5L17.5 6.5" stroke="#cbd5e1" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M13 4L20.5 3.5L19.5 11L15 8.5L13 4Z" fill="#e2e8f0" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M11 8.5C9.2 10.5 9.5 13.5 12 14.5C12.5 12.2 12.5 10.5 11 8.5Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.2" />
        </svg>
      );
    case 'gem_of_true_sight':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <polygon points="12,3 20,9.5 16.5,20 7.5,20 4,9.5" fill="#065f46" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="12,5.5 16.8,10 14.5,17.5 9.5,17.5 7.2,10" fill="#34d399" opacity="0.85" />
          <circle cx="12" cy="12" r="2.3" fill="#ecfdf5" />
        </svg>
      );
    case 'drum_of_endurance':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <ellipse cx="12" cy="7.5" rx="7" ry="3.2" fill="#fef08a" stroke={color} strokeWidth="1.8" />
          <path d="M5 7.5V16.5C5 18.3 8.1 19.8 12 19.8C15.9 19.8 19 18.3 19 16.5V7.5" fill="#854d0e" stroke={color} strokeWidth="1.8" />
          <path d="M5.8 11.2L12 14.8L18.2 11.2M8.5 10L12 17.5L15.5 10" stroke="#fde047" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'mekansm':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 3L19 7V15L12 20.5L5 15V7L12 3Z" fill="#14532d" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M12 7.5V16.5M7.5 12H16.5" stroke="#bbf7d0" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2" fill="#fde047" />
        </svg>
      );
    case 'solar_crest':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 2L14.2 6.8L19.5 6.5L16.2 10.5L20 14L14.8 14.5L12 20.5L9.2 14.5L4 14L7.8 10.5L4.5 6.5L9.8 6.8L12 2Z" fill="#b45309" stroke="#fde047" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="12" cy="11.5" r="4.2" fill="#fef08a" stroke={color} strokeWidth="1.6" />
          <circle cx="12" cy="11.5" r="1.8" fill="#78350f" />
        </svg>
      );
    case 'mage_slayer':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M4.5 19.5L18.5 5.5" stroke="#164e63" strokeWidth="4" strokeLinecap="round" />
          <path d="M5 19L19 5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M11 4.5L19.5 4.5L19.5 13L15.5 9L11 4.5Z" fill="#67e8f9" stroke="#ecfeff" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M7.5 12L12 16.5" stroke="#22d3ee" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'witch_hammer':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19.5L13 11.5" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M10.5 4.5L19.5 13.5L16.5 16.5L7.5 7.5L10.5 4.5Z" fill="#065f46" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12.5 8.5L15.5 11.5" stroke="#a7f3d0" strokeWidth="2" strokeLinecap="round" />
          <circle cx="17.5" cy="6.5" r="2.1" fill="#34d399" />
        </svg>
      );
    case 'storm_mask':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 7C6 4.5 18 4.5 18 7V14C18 17.5 12 20.5 12 20.5C12 20.5 6 17.5 6 14V7Z" fill="#0c4a6e" stroke={color} strokeWidth="1.8" />
          <path d="M9.5 10.5L11.5 11.5M14.5 10.5L12.5 11.5" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M13 4L9.5 11H12.5L10.5 18L15.5 10H12.5L14 4Z" fill="#fef08a" stroke="#38bdf8" strokeWidth="0.8" strokeLinejoin="round" />
        </svg>
      );
    case 'spiked_mordiggian':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 19V11L12 5L18 11V19H6Z" fill="#4c0519" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 2L14 6H10L12 2ZM3 12L7 10V14L3 12ZM21 12L17 10V14L21 12Z" fill="#fb7185" />
          <circle cx="12" cy="13.5" r="3" fill="#fda4af" stroke="#e11d48" strokeWidth="1.4" />
        </svg>
      );
    case 'cursed_crit':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M4.5 19.5L19 5" stroke="#164e63" strokeWidth="4" strokeLinecap="round" />
          <path d="M5 19L19 5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 2.5L14 7.5L19 9.5L14 11.5L12 16.5L10 11.5L5 9.5L10 7.5L12 2.5Z" fill="#e879f9" stroke="#ecfeff" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );
    case 'warden_drum':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <ellipse cx="12" cy="7.5" rx="7" ry="3" fill="#fef08a" stroke={color} strokeWidth="1.8" />
          <path d="M5 7.5V16C5 18 8.1 19.5 12 19.5C15.9 19.5 19 18 19 16V7.5" fill="#14532d" stroke={color} strokeWidth="1.8" />
          <path d="M12 10.5V16.5M9 13.5H15" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'pathfinder_boots':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 5H13.5V13.5L19 15.5V19H6V13.5L7 5Z" fill="#065f46" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7.5 8.5H13M9.5 14.5H16" stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="10.2" cy="11.2" r="1.5" fill="#6ee7b7" />
        </svg>
      );
    case 'reapers_talon':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5.5 18.5C6.5 11.5 10.5 6 19 4.5C16.5 9.5 14.5 13 10.5 19L5.5 18.5Z" fill="#365314" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7.5 16L16 7.5" stroke="#bef264" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="17.5" cy="16.5" r="2.6" fill="#dc2626" stroke="#fde047" strokeWidth="1" />
        </svg>
      );
    case 'hunters_horn':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 16.5C9.5 16.5 14.5 12.5 18.5 5.5L20 11C17 16.5 11.5 19.5 5 19L5 16.5Z" fill="#78350f" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M16.5 6.8L18.5 11.5" stroke="#fef08a" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="9.2" cy="12" r="2.6" fill="#ef4444" stroke="#fde047" strokeWidth="1.1" />
          <path d="M5 14.5L3.2 12.2M4.5 18.2L2.5 19.5" stroke="#fbbf24" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'dark_urn':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M9 4H15L14 7H10L9 4Z" fill="#581c87" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7.5 10C7.5 8 9 7 12 7C15 7 16.5 8 16.5 10L17.5 16C17.5 18.5 15 20 12 20C9 20 6.5 18.5 6.5 16L7.5 10Z" fill="#2e1065" stroke={color} strokeWidth="1.8" />
          <path d="M12 10L14.2 13.5L12 17L9.8 13.5L12 10Z" fill="#e879f9" stroke="#f5d0fe" strokeWidth="0.9" />
          <path d="M5.5 11.5C4.2 12.5 4.2 14.5 5.5 15.5M18.5 11.5C19.8 12.5 19.8 14.5 18.5 15.5" stroke="#c084fc" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'vital_cyclone':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5.5 7C8 5.5 16 5.5 18.5 7" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" />
          <path d="M7 10.5C9.5 9.2 14.5 9.2 17 10.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M8.8 14C10.5 13 13.5 13 15.2 14" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
          <path d="M10.5 17.5C11.5 17 12.5 17 13.5 17.5" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.2" fill="#4ade80" stroke="#fef08a" strokeWidth="1" />
          <path d="M12 19V21" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 5L12 19L17 5C14 8 10 8 7 5Z" fill={color} />
        </svg>
      );
  }
};
