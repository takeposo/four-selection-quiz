const express = require('express');
const path = require('path');
const fs = require('fs');
const QuizManager = require('./quizManager');

// 外部から与えるファイル（データフォルダに置く）
const EXCEL_FILE = 'quizzes.xlsx';
const STATE_FILE = 'quiz_state.json';
const SOUND_FILES = ['quiz.mp3', 'answer.mp3'];

/**
 * Express アプリを生成する
 * @param {Object} options
 * @param {string} options.dataDir - quizzes.xlsx / mp3 / 状態ファイルを置くフォルダ
 * @param {Function} options.staticMiddleware - HTML/CSS/JS を返すミドルウェア
 * @returns {import('express').Express}
 */
function createApp({ dataDir, staticMiddleware }) {
  const app = express();

  // 音声ファイルはデータフォルダから配信（無ければ次のミドルウェアへ）
  for (const file of SOUND_FILES) {
    app.get(`/${file}`, (req, res, next) => {
      const soundPath = path.join(dataDir, file);
      if (!fs.existsSync(soundPath)) return next();
      res.sendFile(soundPath);
    });
  }

  // ミドルウェア
  app.use(staticMiddleware);
  app.use(express.json());

  // グローバルなクイズマネージャーインスタンス
  let quizManager = null;

  // クイズデータを初期化するエンドポイント
  app.get('/api/initialize', (req, res) => {
    try {
      const excelPath = path.join(dataDir, EXCEL_FILE);
      // 状態ファイルパス
      const statePath = path.join(dataDir, STATE_FILE);

      // クエリパラメータでリセットを指定された場合は状態ファイルを削除
      if (req.query && req.query.reset === 'true') {
        try {
          if (fs.existsSync(statePath)) fs.unlinkSync(statePath);
        } catch (e) {
          console.warn('state file remove failed:', e.message);
        }
      }

      quizManager = new QuizManager(excelPath, statePath);
      
      const stats = quizManager.getStats();
      res.json({
        success: true,
        stats: stats
      });
    } catch (error) {
      console.error('初期化エラー:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // 利用可能なジャンル一覧を取得
  app.get('/api/genres', (req, res) => {
    try {
      if (!quizManager) {
        return res.status(400).json({
          success: false,
          error: 'クイズマネージャーが初期化されていません'
        });
      }

      res.json({
        success: true,
        genres: quizManager.getGenres()
      });
    } catch (error) {
      console.error('ジャンル取得エラー:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // 難易度別のクイズ数を取得
  app.get('/api/stats', (req, res) => {
    if (!quizManager) {
      return res.status(400).json({
        success: false,
        error: 'クイズマネージャーが初期化されていません'
      });
    }
    
    res.json({
      success: true,
      stats: quizManager.getStats()
    });
  });

  // クイズ一覧を取得
  app.get('/api/quizzes', (req, res) => {
    try {
      if (!quizManager) {
        return res.status(400).json({
          success: false,
          error: 'クイズマネージャーが初期化されていません'
        });
      }

      const difficulty = req.query.difficulty || null;
      const genre = req.query.genre || null;
      const quizzes = quizManager.getRemainingQuizzes(difficulty, genre);

      res.json({
        success: true,
        quizzes
      });
    } catch (error) {
      console.error('クイズ一覧取得エラー:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // 難易度を指定してクイズを取得
  app.post('/api/quiz', (req, res) => {
    try {
      if (!quizManager) {
        return res.status(400).json({
          success: false,
          error: 'クイズマネージャーが初期化されていません'
        });
      }
      const { difficulty, genre, action, quizId } = req.body;

      // クライアントが正解を要求する場合の処理
      if (action === 'getAnswer') {
        if (!quizId) {
          return res.status(400).json({ success: false, error: 'quizIdが指定されていません' });
        }

        const answer = quizManager.getAnswer(String(quizId));
        if (!answer) {
          return res.status(404).json({ success: false, error: '指定されたクイズが見つかりません' });
        }

        return res.json({ success: true, answer });
      }

      if (action === 'getById') {
        if (!quizId) {
          return res.status(400).json({ success: false, error: 'quizIdが指定されていません' });
        }

        const quiz = quizManager.getQuizById(String(quizId));
        if (!quiz) {
          return res.json({ success: false, error: '指定されたクイズが見つかりません' });
        }

        return res.json({ success: true, quiz });
      }

      if (genre) {
        const quiz = quizManager.getQuizByGenre(genre);

        if (!quiz) {
          return res.json({
            success: false,
            error: 'このジャンルのクイズがありません'
          });
        }

        return res.json({
          success: true,
          quiz: quiz
        });
      }

      // 通常のクイズ取得（難易度指定）
      if (!difficulty) {
        return res.status(400).json({
          success: false,
          error: '難易度が指定されていません'
        });
      }

      const quiz = quizManager.getQuiz(difficulty);

      if (!quiz) {
        return res.json({
          success: false,
          error: 'この難易度のクイズがありません'
        });
      }

      res.json({
        success: true,
        quiz: quiz
      });
    } catch (error) {
      console.error('クイズ取得エラー:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  return app;
}

module.exports = { createApp, EXCEL_FILE, SOUND_FILES };
