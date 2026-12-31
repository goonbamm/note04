import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'notes.json');
const DIST_DIR = path.join(__dirname, 'dist');

const DEFAULT_NOTES = [
  {
    id: 'note-4',
    number: 4,
    date: '12.29',
    category: '기획',
    tags: ['기획', '방향성'],
    title: '핵심 기획 초안 — 스스로 설계하기',
    sections: [
      {
        id: 'sec-4-1',
        heading: '방향의 기준점 세우기',
        body: 'AI에게 실행을 맡기기 전에, 문제의 본질과 우리가 만들고 싶은 감각의 기준점을 스스로 먼저 적어 내려간다. 도구가 빨라질수록 처음 세우는 질문의 해상도가 결과물의 전부를 결정한다.',
      },
      {
        id: 'sec-4-2',
        heading: '불필요한 기능 덜어내기',
        body: '복잡한 폴더와 무거운 서식 바를 모두 걷어내고, 투명한 유리 레이어 위의 핵심 경험에만 집중한다. 화면의 여백과 살아 있는 모션 리듬이 생각을 더 명료하게 만든다.',
      },
      {
        id: 'sec-4-3',
        heading: '다음 검증 기준',
        body: '아침에 앱을 열었을 때 3초 안에 바로 한 문장을 적고, 오른쪽 피드백 렌즈로 스스로 반론을 달아볼 수 있어야 한다.',
      },
    ],
    feedbacks: [
      { id: 'fb-4-1', text: '핵심 가치와 우선순위 정의', done: true },
      { id: 'fb-4-2', text: '불필요한 인터랙션 최소화하기', done: false },
      { id: 'fb-4-3', text: '초안 작성 후 마크다운으로 바로 내보내기 점검', done: false },
      { id: 'fb-4-4', text: '모바일 엄지 동선 기준 하단 글래스 독 검증', done: false },
    ],
    updatedAt: Date.now(),
  },
  {
    id: 'note-3',
    number: 3,
    date: '12.27',
    category: '방향성',
    tags: ['방향성', '루틴'],
    title: 'AI 의존을 줄이는 아침 설계 루틴',
    sections: [
      {
        id: 'sec-3-1',
        heading: '첫 15분은 백지 상태에서 시작하기',
        body: '프롬프트를 열기 전, 내 머릿속의 1차 가설 세 줄을 먼저 이 노트에 적는다. 거친 문장이어도 스스로 세운 뼈대가 있어야 피드백의 기준이 생긴다.',
      },
      {
        id: 'sec-3-2',
        heading: '생각의 파편을 구조로 전환하기',
        body: '단편적인 영감을 모아 핵심 방향성 1문장과 반론 2개로 압축한다. 이 과정을 거치면 실행 단계에서 흔들리지 않는다.',
      },
    ],
    feedbacks: [
      { id: 'fb-3-1', text: '초안과 피드백을 한 화면에서 비교하기', done: true },
      { id: 'fb-3-2', text: '주간 아카이브 회고 필터 활용하기', done: false },
    ],
    updatedAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'note-2',
    number: 2,
    date: '12.24',
    category: '피드백',
    tags: ['피드백', '미감'],
    title: '온보딩 흐름과 첫인상 피드백 정리',
    sections: [
      {
        id: 'sec-2-1',
        heading: '첫인상에서 느껴지는 미감의 차이',
        body: '기존 메모 앱과 가장 크게 갈리는 지점은 기능 개수가 아니라 타이포그래피와 여백, 그리고 손끝에 반응하는 투명한 유리 질감의 디테일이다.',
      },
      {
        id: 'sec-2-2',
        heading: '모션은 과하지 않게, 살아 있게',
        body: '시선을 빼앗는 화려한 효과 대신 호흡하듯 흐르는 흑백 도트 파동과 가장자리 유리 굴절로 현대적인 스튜디오 감각을 완성한다.',
      },
    ],
    feedbacks: [
      { id: 'fb-2-1', text: '다크 글래스 모드 텍스트 대비 재확인', done: false },
      { id: 'fb-2-2', text: '집중 모드 전환 시 헤더 축소 속도 다듬기', done: true },
    ],
    updatedAt: Date.now() - 86400000 * 5,
  },
  {
    id: 'note-1',
    number: 1,
    date: '12.19',
    category: '메모',
    tags: ['메모', '철학'],
    title: '좋은 도구의 미학에 대하여',
    sections: [
      {
        id: 'sec-1-1',
        heading: '디자이너 포트폴리오 같은 기록 공간',
        body: '매일 열어보는 도구가 아름다우면 생각을 적는 행위 자체가 즐거워진다. 흰색과 검정, 투명하게 굴절되는 유리만으로도 충분히 시대를 타지 않는 화면을 만들 수 있다.',
      },
      {
        id: 'sec-1-2',
        heading: '기록이 곧 포트폴리오가 되는 구조',
        body: '쌓여가는 메모가 지저분한 리스트가 아니라 정교하게 큐레이션된 내 생각의 아카이브로 보이게 만드는 것이 이 노트의 존재 이유다.',
      },
    ],
    feedbacks: [
      { id: 'fb-1-1', text: '번호 체계(01, 02, 03) 자동 증가 유지', done: true },
    ],
    updatedAt: Date.now() - 86400000 * 10,
  },
];

async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(DEFAULT_NOTES, null, 2), 'utf8');
  }
}

async function readNotes() {
  await ensureStore();
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_NOTES;
  } catch {
    return DEFAULT_NOTES;
  }
}

async function writeNotes(notes) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(notes, null, 2), 'utf8');
}

function formatToday() {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${mm}.${dd}`;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/notes', async (_req, res) => {
  try {
    const notes = await readNotes();
    notes.sort((a, b) => (b.number ?? 0) - (a.number ?? 0));
    res.json({ notes });
  } catch (err) {
    res.status(500).json({ error: '노트를 불러오지 못했습니다.' });
  }
});

app.post('/api/notes', async (req, res) => {
  try {
    const notes = await readNotes();
    const maxNum = notes.reduce((acc, n) => Math.max(acc, Number(n.number) || 0), 0);
    const nextNum = maxNum + 1;
    const title = String(req.body?.title || '').trim() || '제목 없는 아이디어';
    const category = ['기획', '방향성', '피드백', '메모'].includes(req.body?.category)
      ? req.body.category
      : '기획';

    const newNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      number: nextNum,
      date: formatToday(),
      category,
      tags: Array.isArray(req.body?.tags) && req.body.tags.length > 0 ? req.body.tags : [category],
      title,
      sections:
        Array.isArray(req.body?.sections) && req.body.sections.length > 0
          ? req.body.sections
          : [
              {
                id: `sec-${Date.now()}-1`,
                heading: '핵심 가설',
                body: '',
              },
              {
                id: `sec-${Date.now()}-2`,
                heading: '방향성 메모',
                body: '',
              },
            ],
      feedbacks: Array.isArray(req.body?.feedbacks) ? req.body.feedbacks : [],
      updatedAt: Date.now(),
    };

    notes.unshift(newNote);
    await writeNotes(notes);
    res.status(201).json({ note: newNote });
  } catch (err) {
    res.status(500).json({ error: '노트를 생성하지 못했습니다.' });
  }
});

app.put('/api/notes/:id', async (req, res) => {
  try {
    const notes = await readNotes();
    const idx = notes.findIndex((n) => n.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: '노트를 찾을 수 없습니다.' });
    }
    const existing = notes[idx];
    const body = req.body || {};
    const updated = {
      ...existing,
      title: typeof body.title === 'string' ? body.title : existing.title,
      category: ['기획', '방향성', '피드백', '메모'].includes(body.category)
        ? body.category
        : existing.category,
      tags: Array.isArray(body.tags) ? body.tags.slice(0, 6) : existing.tags,
      sections: Array.isArray(body.sections) ? body.sections : existing.sections,
      feedbacks: Array.isArray(body.feedbacks) ? body.feedbacks : existing.feedbacks,
      updatedAt: Date.now(),
    };
    notes[idx] = updated;
    await writeNotes(notes);
    res.json({ note: updated });
  } catch (err) {
    res.status(500).json({ error: '노트를 저장하지 못했습니다.' });
  }
});

app.delete('/api/notes/:id', async (req, res) => {
  try {
    const notes = await readNotes();
    const next = notes.filter((n) => n.id !== req.params.id);
    if (next.length === notes.length) {
      return res.status(404).json({ error: '노트를 찾을 수 없습니다.' });
    }
    await writeNotes(next);
    res.json({ deletedId: req.params.id });
  } catch (err) {
    res.status(500).json({ error: '노트를 삭제하지 못했습니다.' });
  }
});

app.use(express.static(DIST_DIR));

app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(DIST_DIR, 'index.html'));
});

const PORT = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(PORT, host, () => {
  console.log(`NOTE 04 running at http://localhost:${PORT}`);
});
