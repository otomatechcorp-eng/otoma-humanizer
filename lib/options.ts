export const TONES = ["Professional", "Friendly", "Persuasive", "Simple"] as const;
export type Tone = (typeof TONES)[number];

export const USE_CASES = ["Email", "Marketing copy", "Property listing", "LinkedIn post", "Assignment"] as const;
export type UseCase = (typeof USE_CASES)[number];

export const MAX_INPUT_WORDS = 5000;
export const CHUNK_TARGET_WORDS = 800;
/** Hard cap the API accepts per request (a chunk may run a little over the target). */
export const MAX_CHUNK_WORDS = 1500;

export function isTone(v: unknown): v is Tone {
  return typeof v === "string" && (TONES as readonly string[]).includes(v);
}

export function isUseCase(v: unknown): v is UseCase {
  return typeof v === "string" && (USE_CASES as readonly string[]).includes(v);
}

/** Robotic sample drafts so people can try the tool in one click. */
export const EXAMPLES: Record<UseCase, string> = {
  Email: `Dear Team,

I hope this email finds you well. I am writing to inform you that, in order to leverage our synergies and optimize our workflows going forward, the weekly status meeting will henceforth be moved from Monday at 9:00 AM to Tuesday at 10:30 AM, effective as of next week.

Please be advised that it is of the utmost importance that all team members make the necessary adjustments to their calendars accordingly. Should you have any questions or concerns regarding this matter, please do not hesitate to reach out to me at your earliest convenience.

Best regards,
Dana`,
  "Marketing copy": `In today's fast-paced digital landscape, businesses need cutting-edge solutions to stay ahead of the curve. Our innovative, all-in-one project management platform seamlessly empowers teams to unlock their full potential and elevate their productivity to new heights.

With robust features such as task tracking, shared calendars, and real-time chat, our game-changing tool is the ultimate solution for teams of all sizes. Plans start at $12 per user per month. Sign up today and experience the difference!`,
  "Property listing": `Nestled in the heart of the highly sought-after Riverside neighborhood, this stunning 3-bedroom, 2-bathroom home boasts an abundance of natural light and offers the perfect blend of comfort and style. The spacious open-concept living area seamlessly flows into a modern kitchen featuring quartz countertops and stainless steel appliances.

The property also boasts a beautifully landscaped backyard, a two-car garage, and is located just a short 5-minute walk to Riverside Park and local schools. Listed at $485,000. This is truly a must-see gem that will not last long!`,
  "LinkedIn post": `I am thrilled and humbled to announce that after an incredible journey, I have officially accepted a new position as Head of Operations at Brightline Logistics.

This exciting new chapter represents a tremendous opportunity to leverage my 8 years of supply chain experience to drive meaningful impact. I would like to take this opportunity to express my deepest gratitude to my amazing colleagues at Northway, who have been instrumental in my growth.

I am truly excited for what the future holds. #NewBeginnings #Leadership #Grateful`,
  Assignment: `In conclusion, it is evident that renewable energy plays a crucial role in addressing the multifaceted challenges of climate change. Furthermore, it is important to note that solar and wind power have experienced significant growth in recent years. According to the International Energy Agency (2023), renewables accounted for approximately 30% of global electricity generation in 2022.

Moreover, the transition to renewable energy sources not only reduces greenhouse gas emissions but also fosters economic development through the creation of jobs. However, it is worth mentioning that challenges such as energy storage and grid integration remain significant obstacles that must be overcome in order to achieve a sustainable future.`,
};
