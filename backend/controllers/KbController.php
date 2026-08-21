<?php
// backend/controllers/KbController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/KnowledgeBase.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../middleware/RoleMiddleware.php';

class KbController extends BaseController {
    private KnowledgeBase $kbModel;

    public function __construct() {
        parent::__construct();
        $this->kbModel = new KnowledgeBase();
    }

    /**
     * GET /api/kb
     */
    public function index(): void {
        AuthMiddleware::handle();

        $catId = !empty($_GET['category_id']) ? (int)$_GET['category_id'] : null;
        $search = !empty($_GET['search']) ? trim($_GET['search']) : null;

        $articles = $this->kbModel->getAllArticles($catId, $search);
        $categories = $this->kbModel->getCategories();

        $this->success([
            'categories' => $categories,
            'articles' => $articles
        ], 'Knowledge base articles');
    }

    /**
     * GET /api/kb/{id}
     */
    public function show(array $params): void {
        AuthMiddleware::handle();
        $id = (int)$params['id'];

        $article = $this->kbModel->getArticleById($id);
        if (!$article) {
            $this->notFound('Knowledge base article not found');
        }

        $this->success($article, 'Knowledge base article details');
    }

    /**
     * POST /api/kb
     */
    public function store(): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $input = $this->getJsonInput();

        $this->validate($input, [
            'title' => 'required|min:3|max:200',
            'content' => 'required|min:10',
            'category_id' => 'required|numeric'
        ]);

        $data = [
            'title' => trim($input['title']),
            'content' => trim($input['content']),
            'category_id' => (int)$input['category_id'],
            'author_id' => (int)$user['id'],
            'is_published' => 1
        ];

        $id = $this->kbModel->createArticle($data);
        $this->success(['id' => $id], 'Knowledge base article published', 201);
    }

    /**
     * PUT /api/kb/{id}
     */
    public function update(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $id = (int)$params['id'];
        $input = $this->getJsonInput();

        $article = $this->kbModel->getArticleById($id);
        if (!$article) {
            $this->notFound('Article not found');
        }

        $updateData = [];
        if (isset($input['title'])) $updateData['title'] = trim($input['title']);
        if (isset($input['content'])) $updateData['content'] = trim($input['content']);
        if (isset($input['category_id'])) $updateData['category_id'] = (int)$input['category_id'];

        if (!empty($updateData)) {
            $this->kbModel->update($id, $updateData);
        }

        $updated = $this->kbModel->getArticleById($id);
        $this->success($updated, 'Article updated successfully');
    }

    /**
     * DELETE /api/kb/{id}
     */
    public function destroy(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER']);
        $id = (int)$params['id'];

        $article = $this->kbModel->getArticleById($id);
        if (!$article) {
            $this->notFound('Article not found');
        }

        $this->kbModel->delete($id);
        $this->success(null, 'Knowledge base article deleted');
    }
}
