#!/usr/bin/env python3
"""生成 Cambridge IELTS 5 Test 1 Reading 的 JSON 与前端静态资源。"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
OUT_MASTER = ROOT / "Cambridge_IELTS_5_Test_1_Reading.json"
STATIC_READING = ROOT / "frontend" / "public" / "static" / "reading"


def passage_1_text() -> str:
    return """For the century before Johnson's Dictionary was published in 1775, there had been concern about the state of the English language. There was no standard way of speaking or writing and no agreement as to the best way of bringing some order to the chaos of English spelling. Dr Johnson provided the solution.

There had, of course, been dictionaries in the past, the first of these being a little book of some 120 pages, compiled by a certain Robert Cawdray, published in 1604 under the title A Table Alphabeticall of hard usual English wordes. Like the various dictionaries that came after it during the seventeenth century, Cawdray's tended to concentrate on 'scholarly' words; one function of the dictionary was to enable its student to convey an impression of fine learning.

Beyond the practical need to make order out of chaos, the rise of dictionaries is associated with the rise of the English middle class, who were anxious to define and circumscribe the various worlds to conquer - lexical as well as social and commercial. It is highly appropriate that Dr Samuel Johnson, the very model of an eighteenth-century literary man, as famous in his own time as in ours, should have published his dictionary at the very beginning of the heyday of the middle class.

Johnson was a poet and critic who raised common sense to the heights of genius. His approach to the problems that had worried writers throughout the late seventeenth and early eighteenth centuries was intensely practical. Up until his time, the task of producing a dictionary on such a large scale had seemed impossible without the establishment of an academy to make decisions about right and wrong usage. Johnson decided he did not need an academy to settle arguments about language; he would write a dictionary himself; and he would do it single-handed. Johnson signed the contract for the Dictionary with the bookseller Robert Dosley at a breakfast held at the Golden Anchor Inn near Holborn Bar on 18 June 1764. He was to be paid £1,575 in instalments, and from this he took money to rent 17 Gough Square, in which he set up his 'dictionary workshop'.

James Boswell, his biographer, described the garret where Johnson worked as 'fitted up like a counting house' with a long desk running down the middle at which the copying clerks would work standing up. Johnson himself was stationed on a rickety chair at an 'old crazy deal table' surrounded by a chaos of borrowed books. He was also helped by six assistants, two of whom died whilst the Dictionary was still in preparation.

The work was immense; filling about eighty large notebooks (and without a library to hand). Johnson wrote the definitions of over 40,000 words, and illustrated their many meanings with some 114,000 quotations drawn from English writing on every subject, from the Elizabethans to his own time. He did not expect to achieve complete originality. Working to a deadline, he had to draw on the best of all previous dictionaries, and to make his work one of heroic synthesis. In fact it was very much more. Unlike his predecessors, Johnson treated English very practically, as a living language, with many different shades of meaning. He adopted his definitions on the principle of English common law - according to precedent. After its publication, his Dictionary was not seriously rivalled for over a century.

After many vicissitudes the Dictionary was finally published on 15 April 1775. It was instantly recognised as a landmark throughout Europe. 'This very noble work,' wrote the leading Italian lexicographer, 'will be a perpetual monument of Fame to the Author, an Honour to his own Country in particular, and a general Benefit to the republic of Letters throughout Europe.' The fact that Johnson had taken on the Academies of Europe and matched them (everyone knew that forty French academics had taken forty years to produce the first French national dictionary) was cause for much English celebration.

Johnson had worked for nine years, 'with little assistance of the learned, and without any patronage of the great; not in the soft obscurities of retirement, or under the shelter of academic bowers, but amidst inconvenience and distraction, in sickness and in sorrow'. For all its faults and eccentricities his two-volume work is a masterpiece and a landmark, in his own words, 'setting the orthography, displaying the analogy, regulating the structures, and ascertaining the significations of English words'. It is the corner-stone of Standard English, an achievement which, in James Boswell's words, 'conferred stability on the language of his country'.

The Dictionary, together with his other writing, made Johnson famous and so well esteemed that his friends were able to prevail upon King George III to offer him a pension. From then on, he was to become the Johnson of folklore."""


def passage_2_text() -> str:
    return """A few years ago, in one of the most fascinating and disturbing experiments in behavioural psychology, Stanley Milgram of Yale University tested 40 subjects from all walks of life for their willingness to obey instructions given by a 'leader' in a situation in which the subjects might feel a personal distaste for the actions they were called upon to perform. Specifically, Milgram told each volunteer 'teacher-subject' that the experiment was in the noble cause of education, and was designed to test whether or not punishing pupils for their mistakes would have a positive effect on the pupils' ability to learn.

Milgram's experimental set-up involved placing the teacher-subject before a panel of thirty switches with labels ranging from '15 volts of electricity (slight shock)' to '450 volts (danger - severe shock)' in steps of 15 volts each. The teacher-subject was told that whenever the pupil gave the wrong answer to a question, a shock was to be administered, beginning at the lowest level and increasing in severity with each successive wrong answer. The supposed 'pupil' was in reality an actor hired by Milgram to simulate receiving the shocks by emitting a spectrum of groans, screams and writhings together with an assortment of statements and expletives denouncing both the experiment and the experimenter. Milgram told the teacher-subject to ignore the reactions of the pupil, and to administer whatever level of shock was called for as per the rule governing the experimental situation of the moment.

As the experiment unfolded, the pupil would deliberately give the wrong answers to questions posed by the teacher, thereby bringing on various electrical punishments, even up to the danger level of 300 volts and beyond. Many of the teacher-subjects balked at administering the higher levels of punishment, and turned to Milgram with questioning looks and/or complaints about continuing the experiment. In these situations, Milgram calmly explained that the teacher-subject was to ignore the pupil's cries for mercy and carry on with the experiment. If the subject was still reluctant to proceed, Milgram said that it was important for the sake of the experiment that the procedure be followed through to the end. His final argument was, 'You have no other choice. You must go on.' What Milgram was trying to discover was the number of teacher-subjects who would be willing to administer the highest levels of shock, even in the face of strong personal and moral revulsion against the rules and conditions of the experiment.

Prior to carrying out the experiment, Milgram explained his idea to a group of 39 psychiatrists and asked them to predict the average percentage of people in an ordinary population who would be willing to administer the highest shock level of 450 volts. The overwhelming consensus was that virtually all the teacher-subjects would refuse to obey the experimenter. The psychiatrists felt that 'most subjects would not go beyond 150 volts' and they further anticipated that only four per cent would go up to 300 volts. Furthermore, they thought that only a lunatic fringe of about one in 1,000 would give the highest shock of 450 volts.

What were the actual results? Well, over 60 per cent of the teacher-subjects continued to obey Milgram up to the 450-volt limit! In repetitions of the experiment in other countries, the percentage of obedient teacher-subjects was even higher, reaching 85 per cent in one country. How can we possibly account for this vast discrepancy between what calm, rational, knowledgeable people predict in the comfort of their study and what pressured, flustered, but cooperative 'teachers' actually do in the laboratory of real life?

One's first inclination might be to argue that there must be some sort of built-in animal aggression instinct that was activated by the experiment, and that Milgram's teacher-subjects were just following a genetic need to discharge this pent-up primal urge onto the pupil by administering the electrical shock. A modern hard-core sociobiologist might even go so far as to claim that this aggressive instinct evolved as an advantageous trait, having been of survival value to our ancestors in their struggle against the hardships of life on the plains and in the caves, ultimately finding its way into our genetic make-up as a remnant of our ancient animal ways.

An alternative to this notion of genetic programming is to see the teacher-subjects' actions as a result of the social environment under which the experiment was carried out. As Milgram himself pointed out, 'Most subjects in the experiment see their behaviour in a larger context that is benevolent and useful to society - the pursuit of scientific truth. The psychological laboratory has a strong claim to legitimacy and evokes trust and confidence in those who perform there. An action such as shocking a victim, which in isolation appears evil, acquires a completely different meaning when placed in this setting.'

Thus, in this explanation the subject merges his unique personality and personal and moral code with that of larger institutional structures, surrendering individual properties like loyalty, self-sacrifice and discipline to the service of malevolent systems of authority.

Here we have two radically different explanations for why so many teacher-subjects were willing to forgo their sense of personal responsibility for the sake of an institutional authority figure. The problem for biologists, psychologists and anthropologists is to sort out which of these two polar explanations is more plausible. This, in essence, is the problem of modern sociobiology - to discover the degree to which hard-wired genetic programming dictates, or at least strongly biases, the interaction of animals and humans with their environment, that is, their behaviour. Put another way, sociobiology is concerned with elucidating the biological basis of all behaviour."""


def passage_3_text() -> str:
    return """For many environmentalists, the world seems to be getting worse. They have developed a hit-list of our main fears: that natural resources are running out; that the population is ever growing, leaving less and less to eat; that species are becoming extinct in vast numbers, and that the planet's air and water are becoming ever more polluted.

But a quick look at the facts shows a different picture. First, energy and other natural resources have become more abundant, not less so, since the book The Limits to Growth was published in 1972 by a group of scientists. Second, more food is now produced per head of the world's population than at any time in history. Fewer people are starving. Third, although species are indeed becoming extinct, only about 0.7% of them are expected to disappear in the next 50 years, not 25-50%, as has so often been predicted. And finally, most forms of environmental pollution either appear to have been exaggerated, or are transient - associated with the early phases of industrialisation and therefore best cured not by restricting economic growth, but by accelerating it. One form of pollution - the release of greenhouse gases that causes global warming - does appear to be a phenomenon that is going to extend well into our future, but its total impact is unlikely to pose a devastating problem. A bigger problem may well turn out to be an inappropriate response to it.

Yet opinion polls suggest that many people nurture the belief that environmental standards are declining and four factors seem to cause this disjunction between perception and reality.

One is the lopsidedness built into scientific research. Scientific funding goes mainly to areas with many problems. That may be wise policy, but it will also create an impression that many more potential problems exist than is the case.

Secondly, environmental groups need to be noticed by the mass media. They also need to keep the money rolling in. Understandably, perhaps, they sometimes overstate their arguments. In 1997, for example, the World Wide Fund for Nature issued a press release entitled: 'Two thirds of the world's forests lost forever'. The truth turns out to be nearer 20%.

Though these groups are run overwhelmingly by selfless folk, they nevertheless share many of the characteristics of other lobby groups. That would matter less if people applied the same degree of scepticism to environmental lobbying as they do to lobby groups in other fields. A trade organisation arguing for, say, weaker pollution controls is instantly seen as self-interested. Yet a green organisation opposing such a weakening is seen as altruistic, even if an impartial view of the controls in question might suggest they are doing more harm than good.

A third source of confusion is the attitude of the media. People are clearly more curious about bad news than good. Newspapers and broadcasters are there to provide what the public wants. That, however, can lead to significant distortions of perception. An example was America's encounter with El Niño in 1997 and 1998. This climatic phenomenon was accused of wrecking tourism, causing allergies, melting the ski-slopes and causing 22 deaths. However, according to an article in the Bulletin of the American Meteorological Society, the damage it did was estimated at US$4 billion but the benefits amounted to some US$19 billion.

The fourth factor is poor individual perception. People worry that the endless rise in the amount of stuff everyone throws away will cause the world to run out of places to dispose of waste. Yet, even if America's trash output continues to rise as it has done in the past, and even if the American population doubles by 2100, all the rubbish America produces through the entire 21st century will still take up only one-12,000th of the area of the entire United States.

So what of global warming? As we know, carbon dioxide emissions are causing the planet to warm. The best estimates are that the temperatures will rise by 2-3°C in this century, causing considerable problems, at a total cost of US$5,000 billion.

Despite the intuition that something drastic needs to be done about such a costly problem, economic analyses clearly show it will be far more expensive to cut carbon dioxide emissions radically than to pay the costs of adaptation to the increased temperatures. A model by one of the main authors of the United Nations Climate Change Panel shows how an expected temperature increase of 2.1 degrees in 2100 would only be diminished to an increase of 1.9 degrees. Or to put it another way, the temperature increase that the planet would have experienced in 2094 would be postponed to 2100.

So this does not prevent global warming, but merely buys the world six years. Yet the cost of reducing carbon dioxide emissions, for the United States alone, will be higher than the cost of solving the world's single, most pressing health problem: providing universal access to clean drinking water and sanitation. Such measures would avoid 2 million deaths every year, and prevent half a billion people from becoming seriously ill.

It is crucial that we look at the facts if we want to make the best possible decisions for the future. It may be costly to be overly optimistic - but more costly still to be too pessimistic."""


def questions_passage_1() -> list[dict[str, Any]]:
    opts_ah = ["A", "B", "C", "D", "E", "F", "G", "H"]
    return [
        {
            "type": "intro",
            "text": "Questions 1-3\n\nChoose THREE letters A-H.\nWrite your answers in boxes 1-3 on your answer sheet.\nNB Your answers may be given in any order.\n\nWhich THREE of the following statements are true of Johnson's Dictionary?\n\nA It avoided all scholarly words.\nB It was the only English dictionary in general use for 200 years.\nC It was famous because of the large number of people involved.\nD It focused mainly on language from contemporary texts.\nE There was a time limit for its completion.\nF It ignored work done by previous dictionary writers.\nG It took into account subtleties of meaning.\nH Its definitions were famous for their originality.",
        },
        *[
            {
                "type": "multi",
                "number": n,
                "question": f"Statement choice for question {n} (choose one letter A-H)",
                "options": opts_ah,
            }
            for n in range(1, 4)
        ],
        {
            "type": "intro",
            "text": "Questions 4-7\n\nComplete the summary.\nChoose NO MORE THAN TWO WORDS from the passage for each answer.\nWrite your answers in boxes 4-7 on your answer sheet.",
        },
        {
            "type": "fill-in-line",
            "number": 4,
            "text": "In 1764 Dr Johnson accepted the contract to produce a dictionary. Having rented a garret, he took on a number of ____ , who stood at a long central desk.",
        },
        {
            "type": "fill-in-line",
            "number": 5,
            "text": "Johnson did not have a ____ available to him, but eventually produced definitions of in excess of 40,000 words written down in 80 large notebooks.",
        },
        {
            "type": "fill-in-line",
            "number": 6,
            "text": "On publication, the Dictionary was immediately hailed in many European countries as a landmark. According to his biographer, James Boswell, Johnson's principal achievement was to bring ____ to the English language.",
        },
        {
            "type": "fill-in-line",
            "number": 7,
            "text": "As a reward for his hard work, he was granted a ____ by the king.",
        },
        {
            "type": "intro",
            "text": "Questions 8-13\n\nDo the following statements agree with the information given in Reading Passage 1?\nIn boxes 8-13 on your answer sheet, write\nTRUE if the statement agrees with the information\nFALSE if the statement contradicts the information\nNOT GIVEN if there is no information on this",
        },
        {
            "type": "tfng",
            "number": 8,
            "question": "The growing importance of the middle classes led to an increased demand for dictionaries.",
            "options": ["TRUE", "FALSE", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 9,
            "question": "Johnson has become more well known since his death.",
            "options": ["TRUE", "FALSE", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 10,
            "question": "Johnson had been planning to write a dictionary for several years.",
            "options": ["TRUE", "FALSE", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 11,
            "question": "Johnson set up an academy to help with the writing of his Dictionary.",
            "options": ["TRUE", "FALSE", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 12,
            "question": "Johnson only received payment for his Dictionary on its completion.",
            "options": ["TRUE", "FALSE", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 13,
            "question": "Not all of the assistants survived to see the publication of the Dictionary.",
            "options": ["TRUE", "FALSE", "NOT GIVEN"],
        },
    ]


def questions_passage_2() -> list[dict[str, Any]]:
    opts_ai = list("ABCDEFGHI")
    items = [
        (14, "a biological explanation of the teacher-subjects' behaviour"),
        (15, "the explanation Milgram gave the teacher-subjects for the experiment"),
        (16, "the identity of the pupils"),
        (17, "the expected statistical outcome"),
        (18, "the general aim of sociobiological study"),
        (19, "the way Milgram persuaded the teacher-subjects to continue"),
    ]
    qs: list[dict[str, Any]] = [
        {
            "type": "intro",
            "text": "Questions 14-19\n\nReading Passage 2 has nine paragraphs, A-I.\nWhich paragraph contains the following information?\nWrite the correct letter A-I in boxes 14-19 on your answer sheet.",
        },
        *[
            {
                "type": "single",
                "number": num,
                "question": text,
                "options": opts_ai,
            }
            for num, text in items
        ],
        {
            "type": "intro",
            "text": "Questions 20-22\n\nChoose the correct letter A, B, C or D.\nWrite your answers in boxes 20-22 on your answer sheet.",
        },
        {
            "type": "single",
            "number": 20,
            "question": "The teacher-subjects were told that they were testing whether",
            "options": [
                "A a 450-volt shock was dangerous.",
                "B punishment helps learning.",
                "C the pupils were honest.",
                "D they were suited to teaching.",
            ],
        },
        {
            "type": "single",
            "number": 21,
            "question": "The teacher-subjects were instructed to",
            "options": [
                "A stop when a pupil asked them to.",
                "B denounce pupils who made mistakes.",
                "C reduce the shock level after a correct answer.",
                "D give punishment according to a rule.",
            ],
        },
        {
            "type": "single",
            "number": 22,
            "question": "Before the experiment took place the psychiatrists",
            "options": [
                "A believed that a shock of 150 volts was too dangerous.",
                "B failed to agree on how the teacher-subjects would respond to instructions.",
                "C underestimated the teacher-subjects' willingness to comply with experimental procedure.",
                "D thought that many of the teacher-subjects would administer a shock of 450 volts.",
            ],
        },
        {
            "type": "intro",
            "text": "Questions 23-26\n\nDo the following statements agree with the information given in Reading Passage 2?\nIn boxes 23-26 on your answer sheet, write\nTRUE if the statement agrees with the information\nFALSE if the statement contradicts the information\nNOT GIVEN if there is no information on this",
        },
        {
            "type": "tfng",
            "number": 23,
            "question": "Several of the subjects were psychology students at Yale University.",
            "options": ["TRUE", "FALSE", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 24,
            "question": "Some people may believe that the teacher-subjects' behaviour could be explained as a positive survival mechanism.",
            "options": ["TRUE", "FALSE", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 25,
            "question": "In a sociological explanation, personal values are more powerful than authority.",
            "options": ["TRUE", "FALSE", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 26,
            "question": "Milgram's experiment solves an important question in sociobiology.",
            "options": ["TRUE", "FALSE", "NOT GIVEN"],
        },
    ]
    return qs


def questions_passage_3() -> list[dict[str, Any]]:
    word_list = [
        "A unrealistic",
        "B agreed",
        "C expensive",
        "D right",
        "E long-term",
        "F usual",
        "G surprising",
        "H personal",
        "I urgent",
    ]
    return [
        {
            "type": "intro",
            "text": "Questions 27-32\n\nDo the following statements agree with the claims of the writer in Reading Passage 3?\nIn boxes 27-32 on your answer sheet, write\nYES if the statement agrees with the writer's claims\nNO if the statement contradicts the writer's claims\nNOT GIVEN if it is impossible to say what the writer thinks about this",
        },
        {
            "type": "tfng",
            "number": 27,
            "question": "Environmentalists take a pessimistic view of the world for a number of reasons.",
            "options": ["YES", "NO", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 28,
            "question": "Data on the Earth's natural resources has only been collected since 1972.",
            "options": ["YES", "NO", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 29,
            "question": "The number of starving people in the world has increased in recent years.",
            "options": ["YES", "NO", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 30,
            "question": "Extinct species are being replaced by new species.",
            "options": ["YES", "NO", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 31,
            "question": "Some pollution problems have been correctly linked to industrialisation.",
            "options": ["YES", "NO", "NOT GIVEN"],
        },
        {
            "type": "tfng",
            "number": 32,
            "question": "It would be best to attempt to slow down economic growth.",
            "options": ["YES", "NO", "NOT GIVEN"],
        },
        {
            "type": "intro",
            "text": "Questions 33-37\n\nChoose the correct letter, A, B, C or D.\nWrite your answers in boxes 33-37 on your answer sheet.",
        },
        {
            "type": "single",
            "number": 33,
            "question": "What aspect of scientific research does the writer express concern about in paragraph 4?",
            "options": [
                "A the need to produce results",
                "B the lack of financial support",
                "C the selection of areas to research",
                "D the desire to solve every research problem",
            ],
        },
        {
            "type": "single",
            "number": 34,
            "question": "The writer quotes from the Worldwide Fund for Nature to illustrate how",
            "options": [
                "A influential the mass media can be.",
                "B effective environmental groups can be.",
                "C the mass media can help groups raise funds.",
                "D environmental groups can exaggerate their claims.",
            ],
        },
        {
            "type": "single",
            "number": 35,
            "question": "What is the writer's main point about lobby groups in paragraph 6?",
            "options": [
                "A Some are more active than others.",
                "B Some are better organised than others.",
                "C Some receive more criticism than others.",
                "D Some support more important issues than others.",
            ],
        },
        {
            "type": "single",
            "number": 36,
            "question": "The writer suggests that newspapers print items that are intended to",
            "options": [
                "A educate readers.",
                "B meet their readers' expectations.",
                "C encourage feedback from readers.",
                "D mislead readers.",
            ],
        },
        {
            "type": "single",
            "number": 37,
            "question": "What does the writer say about America's waste problem?",
            "options": [
                "A It will increase in line with population growth.",
                "B It is not as important as we have been led to believe.",
                "C It has been reduced through public awareness of the issues.",
                "D It is only significant in certain areas of the country.",
            ],
        },
        {
            "type": "intro",
            "text": "Questions 38-40\n\nComplete the summary below.\nChoose the correct letter A-I from the list below.\nWrite your answers in boxes 38-40 on your answer sheet.\n\nGLOBAL WARMING\n\nThe writer admits that global warming is a ____ challenge, but says that it will not have a catastrophic impact on our future, if we deal with it in the ____ way. If we try to reduce the levels of greenhouse gases, he believes that it would only have a minimal impact on rising temperatures. He feels it would be better to spend money on the more ____ health problem of providing the world's population with clean drinking water.\n\n" + "\n".join(word_list),
        },
        {
            "type": "single",
            "number": 38,
            "question": "Blank 1 (global warming is a ____ challenge)",
            "options": word_list,
        },
        {
            "type": "single",
            "number": 39,
            "question": "Blank 2 (deal with it in the ____ way)",
            "options": word_list,
        },
        {
            "type": "single",
            "number": 40,
            "question": "Blank 3 (more ____ health problem)",
            "options": word_list,
        },
    ]


def answers() -> dict[str, dict[str, str]]:
    return {
        "passage_1": {
            "1": "D",
            "2": "E",
            "3": "G",
            "4": "copying clerks",
            "5": "library",
            "6": "stability",
            "7": "pension",
            "8": "TRUE",
            "9": "FALSE",
            "10": "NOT GIVEN",
            "11": "FALSE",
            "12": "FALSE",
            "13": "TRUE",
        },
        "passage_2": {
            "14": "F",
            "15": "A",
            "16": "B",
            "17": "D",
            "18": "I",
            "19": "C",
            "20": "B",
            "21": "D",
            "22": "C",
            "23": "NOT GIVEN",
            "24": "TRUE",
            "25": "FALSE",
            "26": "FALSE",
        },
        "passage_3": {
            "27": "YES",
            "28": "NOT GIVEN",
            "29": "NO",
            "30": "NOT GIVEN",
            "31": "YES",
            "32": "NO",
            "33": "C",
            "34": "D",
            "35": "C",
            "36": "B",
            "37": "B",
            "38": "E",
            "39": "D",
            "40": "I",
        },
    }


def build_master() -> dict[str, Any]:
    ans = answers()
    passages = [
        {
            "passageNumber": 1,
            "title": "Johnson's Dictionary",
            "questionRange": [1, 13],
            "recommendedMinutes": 20,
            "passageText": passage_1_text(),
            "questions": questions_passage_1(),
            "answers": ans["passage_1"],
        },
        {
            "passageNumber": 2,
            "title": "Nature or Nurture?",
            "questionRange": [14, 26],
            "recommendedMinutes": 20,
            "passageText": passage_2_text(),
            "questions": questions_passage_2(),
            "answers": ans["passage_2"],
        },
        {
            "passageNumber": 3,
            "title": "The Truth about the Environment",
            "questionRange": [27, 40],
            "recommendedMinutes": 20,
            "passageText": passage_3_text(),
            "questions": questions_passage_3(),
            "answers": ans["passage_3"],
        },
    ]
    return {
        "metadata": {
            "source": "Cambridge IELTS 5 Academic",
            "test": 1,
            "section": "reading",
            "totalQuestions": 40,
            "sourcePdf": "Cambridge-IELTS-05.pdf",
            "note": "Passage text compiled from Cambridge IELTS 5 Test 1; PDF is scanned without text layer.",
        },
        "passages": passages,
    }


def write_static_files(data: dict[str, Any]) -> None:
    STATIC_READING.mkdir(parents=True, exist_ok=True)
    book_id = "5"
    for p in data["passages"]:
        num = p["passageNumber"]
        prefix = f"{book_id}_{num}"
        txt_path = STATIC_READING / f"{prefix}.txt"
        txt_path.write_text(f"{p['title']}\n{p['passageText']}", encoding="utf-8")
        q_path = STATIC_READING / f"{prefix}_q.json"
        q_path.write_text(
            json.dumps(p["questions"], ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        e_path = STATIC_READING / f"{prefix}_a.json"
        e_items = [
            {"number": int(k), "answer": v}
            for k, v in sorted(p["answers"].items(), key=lambda x: int(x[0]))
        ]
        e_path.write_text(
            json.dumps(e_items, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"Wrote {txt_path.name}, {q_path.name}, {e_path.name}")


def main() -> None:
    data = build_master()
    OUT_MASTER.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUT_MASTER}")
    write_static_files(data)


if __name__ == "__main__":
    main()
