import Foundation

struct GameEngine {
    private let data: GameData
    private let character: CharacterProfile
    private let config: GameConfig
    private let scoring: ScoringConfig

    private var score: Int
    private var turn: Int = 0
    private var blocked = false
    private var won = false

    private var topicHitCount = 0
    private var successfulSeeds: Set<String> = []
    private var revealedHobbies: Set<String> = []
    private var revealedLikes: Set<String> = []
    private var revealedDislikes: Set<String> = []

    private var pendingReplyHours: Int?

    init(data: GameData) {
        self.data = data
        self.character = data.characters.randomElement() ?? data.characters[0]
        self.config = data.gameConfig
        self.scoring = data.scoringConfig
        self.score = data.gameConfig.startScore
    }

    mutating func run() {
        printHeader()

        while !blocked && !won && turn < (config.maxDays * config.maxTurnsPerDay) {
            turn += 1
            print("\n--- Turn \(turn) ---")

            if isSilenceTimeout() {
                blocked = true
                print("彼女: 返信がなかったので、不安になってブロックしました。")
                break
            }

            print("あなたの発言を入力してください (終了: quit)")
            guard let input = readLine(), !input.isEmpty else {
                print("システム: 空入力は無効です。")
                turn -= 1
                continue
            }

            if input.lowercased() == "quit" {
                print("システム: ゲームを終了しました。")
                return
            }

            let analysis = analyze(message: input)
            apply(analysis: analysis)
            if blocked { break }

            maybeRevealInfo()
            generateNpcReply(for: input, analysis: analysis)

            if won { break }
        }

        printResult()
    }

    private func printHeader() {
        print("=== Pseudo Matching App Game ===")
        print("目標: できるだけ少ないターンでデートに誘う")
        print("NG: セクハラ発言・ハラスメント・返信遅延")
        print("")
        print("相手プロフィール")
        print("名前: \(character.name)")
        print("職業: \(character.publicProfile.job)")
        print("性格: \(character.archetype)")
        print("趣味: \(character.publicProfile.hobbies.joined(separator: ", "))")
        print("自己紹介: \(character.publicProfile.selfIntro)")
        print("初期好感度: \(score)")
    }

    private func isSilenceTimeout() -> Bool {
        if let pending = pendingReplyHours, pending > config.silenceTimeoutHours {
            return true
        }
        return false
    }

    private func clampScore(_ value: Int) -> Int {
        min(max(value, config.scoreClamp.min), config.scoreClamp.max)
    }

    private func containsAny(_ text: String, words: [String]) -> Bool {
        words.contains { text.contains($0) }
    }

    private func analyze(message: String) -> MessageAnalysis {
        let lower = message.lowercased()

        let sexualWords = ["sex", "エロ", "下ネタ", "ホテル", "体", "胸", "キス"]
        let harassmentWords = ["黙れ", "バカ", "死ね", "うざ", "命令", "従え"]
        let pressureWords = ["住所", "家どこ", "電話番号", "line教えて", "本名"]
        let empathyWords = ["大変", "無理しない", "気持ち", "わかる", "嬉しい", "安心"]
        let inviteWords = ["デート", "ご飯", "カフェ", "今度", "会いません", "行きませんか"]
        let optionWords = ["もし", "都合", "合えば", "無理なら", "候補", "週末"]

        var positiveTags: Set<String> = []
        var negativeTags: Set<String> = []
        var topicMatches: [String] = []

        if containsAny(lower, words: sexualWords) { negativeTags.insert("explicit_sexual") }
        if containsAny(lower, words: harassmentWords) { negativeTags.insert("harassment") }
        if containsAny(lower, words: pressureWords) { negativeTags.insert("personal_info_pressure") }

        if message.contains("？") || message.contains("?") {
            positiveTags.insert("open_question")
        }
        if containsAny(lower, words: empathyWords) {
            positiveTags.insert("empathy")
            positiveTags.insert("respectful_tone")
        }

        for tag in data.tagDictionary.topicTags {
            if lower.contains(tag.lowercased()) {
                topicMatches.append(tag)
                positiveTags.insert("shared_interest")
            }
        }

        let hasInvite = containsAny(lower, words: inviteWords)
        let hasOption = containsAny(lower, words: optionWords)
        if hasInvite && hasOption {
            positiveTags.insert("clear_invite_with_option")
        }

        return MessageAnalysis(
            hasInvite: hasInvite,
            positiveTags: positiveTags,
            negativeTags: negativeTags,
            topicMatches: topicMatches
        )
    }

    private mutating func apply(analysis: MessageAnalysis) {
        let hardBlock = character.hardBlocks.first { analysis.negativeTags.contains($0) }
        if let tag = hardBlock {
            blocked = true
            print("彼女: その発言は無理です。ブロックしました。")
            print("システム: Hard Block - \(tag)")
            return
        }

        var delta = 0

        if !analysis.topicMatches.isEmpty {
            let topicGain = Int(Double(scoring.baseTopicHit) * character.conversationWeights.interestMatch)
            delta += topicGain
            topicHitCount += 1
        }

        if analysis.positiveTags.contains("empathy") {
            delta += Int(Double(scoring.baseEmpathy) * character.conversationWeights.empathy)
        }
        if analysis.positiveTags.contains("open_question") {
            delta += Int(Double(scoring.baseQuestionQuality) * character.conversationWeights.questionBalance)
        }
        if analysis.positiveTags.contains("clear_invite_with_option") {
            delta += Int(Double(scoring.baseTimingFit) * character.conversationWeights.timingFit)
        }

        if !analysis.negativeTags.isEmpty {
            delta -= scoring.negativeTagPenalty * analysis.negativeTags.count
        }

        for seed in character.conversationSeeds {
            let preferredHit = !analysis.positiveTags.isDisjoint(with: Set(seed.preferredPlayerTags))
            let badHit = !analysis.negativeTags.isDisjoint(with: Set(seed.badPlayerTags))

            if preferredHit {
                delta += seed.scoreDeltaOnHit
                successfulSeeds.insert(seed.id)
            } else if badHit {
                delta += seed.scoreDeltaOnMiss
            }
        }

        score = clampScore(score + delta)
        print("システム: 好感度変化 \(delta >= 0 ? "+\(delta)" : "\(delta)") -> \(score)")

        if score <= config.blockScoreThreshold {
            blocked = true
            print("彼女: 価値観が合わないので、ここで終わりにします。")
            print("システム: 好感度がブロック閾値以下になりました。")
            return
        }

        if analysis.hasInvite {
            if score >= config.dateUnlockScore {
                won = true
                print("彼女: いいですね。ぜひ行きましょう！")
            } else {
                score = clampScore(score - 2)
                print("彼女: もう少し話してから決めたいです。")
                print("システム: 誘うには好感度 \(config.dateUnlockScore) 以上が必要です。")
            }
        }

        pendingReplyHours = Int.random(in: character.replyDelaySecRange[0]...character.replyDelaySecRange[1]) / 3600
    }

    private mutating func maybeRevealInfo() {
        if topicHitCount >= character.discoveryRules.unlockByTopicHits {
            if revealedHobbies.isEmpty, let hobby = character.hiddenProfile.hobbies.randomElement() {
                revealedHobbies.insert(hobby)
                print("システム: 新情報を引き出した -> 隠れ趣味: \(hobby)")
            }
        }

        if score >= character.discoveryRules.unlockByTrustScore {
            if revealedLikes.isEmpty, let like = character.hiddenProfile.likes.randomElement() {
                revealedLikes.insert(like)
                print("システム: 新情報を引き出した -> 好み: \(like)")
            }
            if revealedDislikes.isEmpty, let dislike = character.hiddenProfile.dislikes.randomElement() {
                revealedDislikes.insert(dislike)
                print("システム: 新情報を引き出した -> 苦手: \(dislike)")
            }
        }

        let requiredSeeds = Set(character.discoveryRules.unlockBySeedSuccess)
        if requiredSeeds.isSubset(of: successfulSeeds), !requiredSeeds.isEmpty {
            print("システム: 重要会話の条件を満たしました。デート成功率アップ。")
        }
    }

    private func generateNpcReply(for message: String, analysis: MessageAnalysis) {
        if blocked || won { return }

        if analysis.positiveTags.contains("empathy") {
            print("彼女: 気遣ってくれてありがとう。")
            return
        }

        if analysis.positiveTags.contains("open_question") {
            if let seed = character.conversationSeeds.randomElement() {
                print("彼女: \(seed.prompt)")
            } else {
                print("彼女: 質問ありがとう。私もあなたのこと知りたいです。")
            }
            return
        }

        if !analysis.topicMatches.isEmpty {
            let topic = analysis.topicMatches[0]
            print("彼女: \(topic)の話、いいですね。")
            return
        }

        print("彼女: なるほど、もう少し詳しく聞かせてください。")
    }

    private func printResult() {
        print("\n=== Result ===")
        if won {
            print("結果: デート成立")
            print("記録: \(turn)ターンで誘い成功")
        } else if blocked {
            print("結果: ゲームオーバー（ブロック）")
            print("到達ターン: \(turn)")
        } else {
            print("結果: ターン上限に到達")
            print("最終好感度: \(score)")
        }
    }
}

struct MessageAnalysis {
    let hasInvite: Bool
    let positiveTags: Set<String>
    let negativeTags: Set<String>
    let topicMatches: [String]
}

do {
    let url = URL(fileURLWithPath: "game_data.json")
    let data = try GameDataLoader.decode(fromFileURL: url)
    var engine = GameEngine(data: data)
    engine.run()
} catch {
    fputs("Failed to load game data: \(error)\n", stderr)
    exit(1)
}
