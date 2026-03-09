export type Scenario = {
  key: string;
  title: string;
  desc: string;
  icon: string; // lucide icon name
};

export const SCENARIOS: Scenario[] = [
  { key: "naked-afraid", title: "Naked & Afraid", icon: "trees", desc: "Dropped in the wilderness with nothing. Who survives together?" },
  { key: "amazing-race", title: "Amazing Race", icon: "globe", desc: "Racing around the world. Who's the ultimate travel duo?" },
  { key: "escape-room", title: "Escape Room", icon: "lock-keyhole", desc: "Locked in with one hour. Who cracks the code together?" },
  { key: "zombie-apocalypse", title: "Zombie Apocalypse", icon: "skull", desc: "The dead are rising. Who do you want by your side?" },
  { key: "start-business", title: "Start a Business", icon: "briefcase", desc: "One shot at a startup. Who's your co-founder?" },
  { key: "heist-crew", title: "Heist Crew", icon: "drama", desc: "Planning the perfect heist. Who's your partner in crime?" },
  { key: "deserted-island", title: "Deserted Island", icon: "palm-tree", desc: "Stranded with one person. Who keeps you sane?" },
  { key: "road-trip", title: "Road Trip", icon: "car", desc: "Cross-country, one car. Who's riding shotgun?" },
  { key: "cook-off", title: "Cook-Off", icon: "chef-hat", desc: "Iron Chef style showdown. Who's your kitchen partner?" },
  { key: "debate-team", title: "Debate Team", icon: "mic", desc: "Argue anything, win everything. Who's your rhetorical weapon?" },
  { key: "bar-fight", title: "Bar Fight", icon: "swords", desc: "Things just went sideways. Who's got your back?" },
  { key: "talent-show", title: "Talent Show", icon: "sparkles", desc: "One performance, one shot at glory. Who's your act partner?" },
] as const;

export function getScenario(key: string): Scenario | undefined {
  return SCENARIOS.find(s => s.key === key);
}
