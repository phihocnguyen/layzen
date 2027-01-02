// Very common words that Vietnamese Wiktionary's data lacks, written for Layzen.
import type { DictionaryEntry } from './lookup';

const word = (ipa: string, part: string, meaning: string, base?: string): DictionaryEntry =>
  base ? [ipa, [[part, [meaning]]], base] : [ipa, [[part, [meaning]]]];

export const SUPPLEMENT: Record<string, DictionaryEntry> = {
  am: word('æm', 'Động từ', 'Thì, là (đi với I)', 'be'),
  best: word('bɛst', 'Tính từ', 'Tốt nhất, giỏi nhất', 'good'),
  his: word('hɪz', 'Đại từ', 'Của anh ấy, của ông ấy, của nó'),
  off: word('ɔf', 'Phó từ', 'Đi, rời ra; tắt (đèn, máy); nghỉ'),
  new: word('ˈnu', 'Tính từ', 'Mới, mới mẻ'),
  these: word('ˈðiz', 'Đại từ', 'Những cái này, những người này', 'this'),
  should: word('ˈʃʊd', 'Trợ động từ', 'Nên, phải'),
  ok: word('ˌoʊˈkeɪ', 'Thán từ', 'Được, ổn, đồng ý'),
  uh: word('ˈʌ', 'Thán từ', 'Ờ, à'),
  um: word('ˈʌm', 'Thán từ', 'Ừm'),
  gonna: word('ˈɡɑnə', 'Cách nói thân mật', 'Sẽ, sắp (going to)'),
  wanna: word('ˈwɑnə', 'Cách nói thân mật', 'Muốn (want to)'),
  gotta: word('ˈɡɑtə', 'Cách nói thân mật', 'Phải (got to)'),
  guys: word('ˈɡaɪz', 'Danh từ', 'Các bạn, mọi người; mấy anh chàng', 'guy'),
  which: word('ˈwɪtʃ', 'Đại từ', 'Cái nào, người nào; cái mà'),
  yourself: word('jɚˈsɛlf', 'Đại từ', 'Chính bạn, bản thân bạn'),
  himself: word('hɪmˈsɛlf', 'Đại từ', 'Chính anh ấy, bản thân anh ấy'),
  born: word('ˈbɔrn', 'Tính từ', 'Được sinh ra; bẩm sinh', 'bear'),
  eat: word('ˈit', 'Động từ', 'Ăn'),
  white: word('ˈwaɪt', 'Tính từ', 'Trắng'),
  problem: word('ˈprɑbləm', 'Danh từ', 'Vấn đề, bài toán; chuyện khó giải quyết'),
  baby: word('ˈbeɪbi', 'Danh từ', 'Em bé; cưng, người yêu'),
  table: word('ˈteɪbəl', 'Danh từ', 'Cái bàn; bảng biểu'),
  single: word('ˈsɪŋɡəl', 'Tính từ', 'Đơn, một; độc thân'),
  "can't": word('ˈkænt', 'Trợ động từ', 'Không thể (cannot)', 'can'),
  "won't": word('ˈwoʊnt', 'Trợ động từ', 'Sẽ không (will not)', 'will'),
};

/** Forms that no spelling rule leads back from. */
export const IRREGULAR: Record<string, string> = {
  came: 'come', found: 'find', made: 'make', saw: 'see', seen: 'see', took: 'take', taken: 'take',
  got: 'get', gotten: 'get', gave: 'give', given: 'give', knew: 'know', known: 'know', thought: 'think',
  told: 'tell', said: 'say', says: 'say', has: 'have', had: 'have', did: 'do', done: 'do', does: 'do',
  went: 'go', gone: 'go', bought: 'buy', brought: 'bring', kept: 'keep', felt: 'feel', meant: 'mean',
  paid: 'pay', ran: 'run', sat: 'sit', stood: 'stand', wrote: 'write', written: 'write', men: 'man',
  women: 'woman', people: 'person', feet: 'foot', teeth: 'tooth', mice: 'mouse',
};
