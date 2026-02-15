import Foundation

struct GameData: Codable {
    let schemaVersion: String
    let gameConfig: GameConfig
    let scoringConfig: ScoringConfig
    let rtaConfig: RTAConfig
    let playerInit: Player
    let tagDictionary: TagDictionary
    let characters: [CharacterProfile]
    let sampleSessionState: SessionState
}

struct GameConfig: Codable {
    let maxDays: Int
    let maxTurnsPerDay: Int
    let startScore: Int
    let dateUnlockScore: Int
    let blockScoreThreshold: Int
    let silenceTimeoutHours: Int
    let scoreClamp: ScoreClamp
}

struct ScoreClamp: Codable {
    let min: Int
    let max: Int
}

struct ScoringConfig: Codable {
    let baseTopicHit: Int
    let baseEmpathy: Int
    let baseQuestionQuality: Int
    let baseTimingFit: Int
    let verboseSpamPenalty: Int
    let negativeTagPenalty: Int
    let seedHitBonus: Int
    let seedMissPenalty: Int
}

struct RTAConfig: Codable {
    let enabled: Bool
    let timerStartEvent: String
    let timerEndEvent: String
    let timeFormat: String
    let fixedSeedPerRun: Bool
    let leaderboardCategories: [String]
    let disqualifyRules: [String]
    let timePenaltySeconds: Int
}

struct Player: Codable {
    let xp: Int
    let level: Int
    let skills: Skills
}

struct Skills: Codable {
    let activeListening: Int
    let empathy: Int
    let questionDesign: Int
    let timingControl: Int
    let datePlanning: Int
    let boundaryRespect: Int

    private enum CodingKeys: String, CodingKey {
        case activeListening = "active_listening"
        case empathy
        case questionDesign = "question_design"
        case timingControl = "timing_control"
        case datePlanning = "date_planning"
        case boundaryRespect = "boundary_respect"
    }
}

struct TagDictionary: Codable {
    let positiveTags: [String]
    let negativeTags: [String]
    let topicTags: [String]
}

struct CharacterProfile: Codable {
    let id: String
    let name: String
    let archetype: String
    let replyDelaySecRange: [Int]
    let publicProfile: PublicProfile
    let hiddenProfile: HiddenProfile
    let discoveryRules: DiscoveryRules
    let topicAffinity: [String: Double]
    let conversationWeights: ConversationWeights
    let hardBlocks: [String]
    let conversationSeeds: [ConversationSeed]
}

struct PublicProfile: Codable {
    let job: String
    let hobbies: [String]
    let selfIntro: String
}

struct HiddenProfile: Codable {
    let hobbies: [String]
    let likes: [String]
    let dislikes: [String]
}

struct DiscoveryRules: Codable {
    let unlockByTopicHits: Int
    let unlockByTrustScore: Int
    let unlockBySeedSuccess: [String]
}

struct ConversationWeights: Codable {
    let interestMatch: Double
    let questionBalance: Double
    let empathy: Double
    let timingFit: Double
    let respectBoundary: Double

    private enum CodingKeys: String, CodingKey {
        case interestMatch = "interest_match"
        case questionBalance = "question_balance"
        case empathy
        case timingFit = "timing_fit"
        case respectBoundary = "respect_boundary"
    }
}

struct ConversationSeed: Codable {
    let id: String
    let prompt: String
    let preferredPlayerTags: [String]
    let badPlayerTags: [String]
    let scoreDeltaOnHit: Int
    let scoreDeltaOnMiss: Int
    let skillRewards: SkillReward
}

struct SkillReward: Codable {
    let activeListening: Int?
    let empathy: Int?
    let questionDesign: Int?
    let timingControl: Int?
    let datePlanning: Int?
    let boundaryRespect: Int?

    private enum CodingKeys: String, CodingKey {
        case activeListening = "active_listening"
        case empathy
        case questionDesign = "question_design"
        case timingControl = "timing_control"
        case datePlanning = "date_planning"
        case boundaryRespect = "boundary_respect"
    }
}

struct SessionState: Codable {
    let mode: String
    let characterId: String
    let day: Int
    let turn: Int
    let score: Int
    let status: String
    let currentSeedId: String?
    let discovery: DiscoveryState
    let timers: SessionTimers
    let history: [HistoryItem]
}

struct DiscoveryState: Codable {
    let revealedHiddenHobbies: [String]
    let revealedLikes: [String]
    let revealedDislikes: [String]
    let topicHitCount: Int
    let successfulSeedIds: [String]
}

struct SessionTimers: Codable {
    let rtaStartAt: String?
    let rtaEndAt: String?
    let lastUserMessageAt: String?
    let lastNpcMessageAt: String?
}

struct HistoryItem: Codable {
    let speaker: Speaker
    let message: String
    let timestamp: String
    let tags: [String]
}

enum Speaker: String, Codable {
    case player
    case npc
    case system
}

enum GameDataLoader {
    static func decode(from data: Data) throws -> GameData {
        let decoder = JSONDecoder()
        return try decoder.decode(GameData.self, from: data)
    }

    static func decode(fromFileURL url: URL) throws -> GameData {
        let data = try Data(contentsOf: url)
        return try decode(from: data)
    }
}
