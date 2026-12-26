/*
 * The C++ and Python source of the tree, one entry per member, as rows [text, keys]. The
 * operations in ../operations/ perform exactly these statements and name their keys.
 */
export const HEAD = {
  cpp: (includes) => [
    ...includes.map((name) => [`#include <${name}>`]),
    ['using namespace std;'],
    [''],
    ['struct Node {'],
    ['    int key;'],
    ['    Node* left = nullptr;'],
    ['    Node* right = nullptr;'],
    ['    explicit Node(int k) : key(k) {}'],
    ['};'],
    [''],
    ['class BST {'],
    ['public:'],
    ['    BST() = default;'],
    ['    BST(const BST&) = delete;'],
    ['    BST& operator=(const BST&) = delete;'],
    ['    ~BST() { clear(root); }'],
  ],
  python: (includes) => [
    ...(includes.includes('queue') ? [['from collections import deque'], [''], ['']] : []),
    ['class Node:'],
    ['    def __init__(self, key):'],
    ['        self.key = key'],
    ['        self.left = None'],
    ['        self.right = None'],
    [''], [''],
    ['class BST:'],
    ['    def __init__(self):'],
    ['        self.root = None'],
    ['        self.count = 0'],
  ],
};

export const TAIL = {
  cpp: [
    [''],
    ['private:'],
    ['    Node* root = nullptr;'],
    ['    int count = 0;'],
    [''],
    ['    static void clear(Node* node) {'],
    ['        if (node == nullptr) return;'],
    ['        clear(node->left);'],
    ['        clear(node->right);'],
    ['        delete node;'],
    ['    }'],
    ['};'],
  ],
  python: [],
};

const insert = {
  cpp: [
    ['bool insert(int key) {'],
    ['    Node* parent = nullptr;', 'put.init'],
    ['    Node* cur = root;', 'put.init'],
    ['    while (cur != nullptr) {', 'put.loop'],
    ['        if (key == cur->key) return false;  // no duplicates', 'put.equal'],
    ['        parent = cur;', 'put.move'],
    ['        if (key < cur->key) cur = cur->left;', 'put.left'],
    ['        else cur = cur->right;', 'put.right'],
    ['    }'],
    ['    Node* node = new Node(key);', 'put.create'],
    ['    if (parent == nullptr) root = node;', 'put.first'],
    ['    else if (key < parent->key) parent->left = node;', 'put.linkLeft'],
    ['    else parent->right = node;', 'put.linkRight'],
    ['    count++;', 'put.count'],
    ['    return true;'],
    ['}'],
  ],
  python: [
    ['def insert(self, key):'],
    ['    parent = None', 'put.init'],
    ['    cur = self.root', 'put.init'],
    ['    while cur is not None:', 'put.loop'],
    ['        if key == cur.key:', 'put.equal'],
    ['            return False  # no duplicates'],
    ['        parent = cur', 'put.move'],
    ['        if key < cur.key:', ['put.left']],
    ['            cur = cur.left', 'put.left'],
    ['        else:', 'put.right'],
    ['            cur = cur.right', 'put.right'],
    ['    node = Node(key)', 'put.create'],
    ['    if parent is None:'],
    ['        self.root = node', 'put.first'],
    ['    elif key < parent.key:'],
    ['        parent.left = node', 'put.linkLeft'],
    ['    else:'],
    ['        parent.right = node', 'put.linkRight'],
    ['    self.count += 1', 'put.count'],
    ['    return True'],
  ],
};

const print = {
  cpp: [
    ['void print() const {'],
    ['    cout << "Inorder:";', 'print'],
    ['    printInorder(root);', 'print'],
    ['    cout << (root ? "" : " (empty)") << "\\nPreorder:";', 'print'],
    ['    printPreorder(root);', 'print'],
    ['    cout << (root ? "" : " (empty)") << "\\nNodes: " << count << "\\n";', 'print'],
    ['}'],
    [''],
    ['static void printInorder(const Node* node) {'],
    ['    if (node == nullptr) return;'],
    ['    printInorder(node->left);'],
    ['    cout << " " << node->key;'],
    ['    printInorder(node->right);'],
    ['}'],
    [''],
    ['static void printPreorder(const Node* node) {'],
    ['    if (node == nullptr) return;'],
    ['    cout << " " << node->key;'],
    ['    printPreorder(node->left);'],
    ['    printPreorder(node->right);'],
    ['}'],
  ],
  python: [
    ['def print(self):'],
    ['    print("Inorder:", " ".join(self.keys_inorder(self.root)) or "(empty)")', 'print'],
    ['    print("Preorder:", " ".join(self.keys_preorder(self.root)) or "(empty)")', 'print'],
    ['    print("Nodes:", self.count)', 'print'],
    [''],
    ['def keys_inorder(self, node):'],
    ['    if node is None:'],
    ['        return []'],
    ['    return self.keys_inorder(node.left) + [str(node.key)] + self.keys_inorder(node.right)'],
    [''],
    ['def keys_preorder(self, node):'],
    ['    if node is None:'],
    ['        return []'],
    ['    return [str(node.key)] + self.keys_preorder(node.left) + self.keys_preorder(node.right)'],
  ],
};

/* The recursive traversals differ only in the order of the three statements. */
const recursive = (name, order) => {
  const py = name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
  const cpp = {
    left: [`    ${name}(node->left, out);`, 'trav.left'],
    visit: ['    out.push_back(node->key);  // visit', 'trav.visit'],
    right: [`    ${name}(node->right, out);`, 'trav.right'],
  };
  const python = {
    left: [`    self.${py}_from(node.left, out)`, 'trav.left'],
    visit: ['    out.append(node.key)  # visit', 'trav.visit'],
    right: [`    self.${py}_from(node.right, out)`, 'trav.right'],
  };
  return {
    cpp: [
      [`vector<int> ${name}() const {`],
      ['    vector<int> out;', 'trav.init'],
      [`    ${name}(root, out);`, 'trav.start'],
      ['    return out;', 'trav.done'],
      ['}'],
      [''],
      [`static void ${name}(const Node* node, vector<int>& out) {`],
      ['    if (node == nullptr) return;', 'trav.null'],
      ...order.map((part) => cpp[part]),
      ['}'],
    ],
    python: [
      [`def ${py}(self):`],
      ['    out = []', 'trav.init'],
      [`    self.${py}_from(self.root, out)`, 'trav.start'],
      ['    return out', 'trav.done'],
      [''],
      [`def ${py}_from(self, node, out):`],
      ['    if node is None:', 'trav.null'],
      ['        return', 'trav.null'],
      ...order.map((part) => python[part]),
    ],
  };
};

const levelOrder = {
  cpp: [
    ['vector<int> levelOrder() const {'],
    ['    vector<int> out;', 'lvl.init'],
    ['    queue<const Node*> waiting;', 'lvl.init'],
    ['    if (root != nullptr) waiting.push(root);', 'lvl.root'],
    ['    while (!waiting.empty()) {', 'lvl.loop'],
    ['        const Node* node = waiting.front();', 'lvl.take'],
    ['        waiting.pop();', 'lvl.take'],
    ['        out.push_back(node->key);  // visit', 'lvl.visit'],
    ['        if (node->left != nullptr) waiting.push(node->left);', 'lvl.left'],
    ['        if (node->right != nullptr) waiting.push(node->right);', 'lvl.right'],
    ['    }'],
    ['    return out;', 'lvl.done'],
    ['}'],
  ],
  python: [
    ['def level_order(self):'],
    ['    out = []', 'lvl.init'],
    ['    waiting = deque()', 'lvl.init'],
    ['    if self.root is not None:', 'lvl.root'],
    ['        waiting.append(self.root)', 'lvl.root'],
    ['    while waiting:', 'lvl.loop'],
    ['        node = waiting.popleft()', 'lvl.take'],
    ['        out.append(node.key)  # visit', 'lvl.visit'],
    ['        if node.left is not None:', 'lvl.left'],
    ['            waiting.append(node.left)', 'lvl.left'],
    ['        if node.right is not None:', 'lvl.right'],
    ['            waiting.append(node.right)', 'lvl.right'],
    ['    return out', 'lvl.done'],
  ],
};

const find = {
  cpp: [
    ['// The node with the key, or nullptr'],
    ['const Node* find(int key) const {'],
    ['    const Node* cur = root;', 'find.init'],
    ['    while (cur != nullptr) {', 'find.loop'],
    ['        if (key == cur->key) return cur;', 'find.equal'],
    ['        if (key < cur->key) cur = cur->left;', 'find.left'],
    ['        else cur = cur->right;', 'find.right'],
    ['    }'],
    ['    return nullptr;', 'find.absent'],
    ['}'],
  ],
  python: [
    ['# The node with the key, or None'],
    ['def find(self, key):'],
    ['    cur = self.root', 'find.init'],
    ['    while cur is not None:', 'find.loop'],
    ['        if key == cur.key:', 'find.equal'],
    ['            return cur', 'find.equal'],
    ['        if key < cur.key:', 'find.left'],
    ['            cur = cur.left', 'find.left'],
    ['        else:', 'find.right'],
    ['            cur = cur.right', 'find.right'],
    ['    return None', 'find.absent'],
  ],
};

const extreme = (name, side) => ({
  cpp: [
    [`// The ${name === 'findMin' ? 'smallest' : 'largest'} key is the last node on the way ${side}`],
    [`const Node* ${name}() const {`],
    ['    if (root == nullptr) return nullptr;', 'ext.empty'],
    ['    const Node* cur = root;', 'ext.init'],
    [`    while (cur->${side} != nullptr) cur = cur->${side};`, ['ext.loop', 'ext.move']],
    ['    return cur;', 'ext.done'],
    ['}'],
  ],
  python: [
    [`# The ${name === 'findMin' ? 'smallest' : 'largest'} key is the last node on the way ${side}`],
    [`def ${name === 'findMin' ? 'find_min' : 'find_max'}(self):`],
    ['    if self.root is None:', 'ext.empty'],
    ['        return None', 'ext.empty'],
    ['    cur = self.root', 'ext.init'],
    [`    while cur.${side} is not None:`, 'ext.loop'],
    [`        cur = cur.${side}`, 'ext.move'],
    ['    return cur', 'ext.done'],
  ],
});

const insertFirst = {
  cpp: [
    ['string insertFirst(int key) {'],
    ['    if (root != nullptr) return "not empty";', 'first.check'],
    ['    Node* node = new Node(key);', 'ins.create'],
    ['    root = node;', 'ins.first'],
    ['    count++;', 'ins.count'],
    ['    return "inserted";', 'ins.done'],
    ['}'],
  ],
  python: [
    ['def insert_first(self, key):'],
    ['    if self.root is not None:', 'first.check'],
    ['        return "not empty"', 'first.check'],
    ['    node = Node(key)', 'ins.create'],
    ['    self.root = node', 'ins.first'],
    ['    self.count += 1', 'ins.count'],
    ['    return "inserted"', 'ins.done'],
  ],
};

/* Insertion of a child on a chosen side of a chosen parent. */
const insertChild = (side) => {
  const wrong = side === 'left' ? '>' : '<';
  return {
    cpp: [
      [`string insert${side === 'left' ? 'Left' : 'Right'}(int parentKey, int key) {`],
      ['    Node* parent = nullptr;', 'walk.init'],
      ['    Node* cur = root;', 'walk.init'],
      ['    while (cur != nullptr) {', 'walk.loop'],
      ['        if (key == cur->key) return "duplicate";', 'walk.equal'],
      ['        parent = cur;', 'walk.move'],
      ['        if (key < cur->key) cur = cur->left;', 'walk.left'],
      ['        else cur = cur->right;', 'walk.right'],
      ['    }'],
      ['    // The walk ends at the only place where the key may go'],
      [`    if (parent == nullptr || parent->key != parentKey || key ${wrong} parentKey) {`, 'ins.check'],
      ['        return "invalid place";', 'ins.invalid'],
      ['    }'],
      ['    Node* node = new Node(key);', 'ins.create'],
      [`    parent->${side} = node;`, 'ins.link'],
      ['    count++;', 'ins.count'],
      ['    return "inserted";', 'ins.done'],
      ['}'],
    ],
    python: [
      [`def insert_${side}(self, parent_key, key):`],
      ['    parent = None', 'walk.init'],
      ['    cur = self.root', 'walk.init'],
      ['    while cur is not None:', 'walk.loop'],
      ['        if key == cur.key:', 'walk.equal'],
      ['            return "duplicate"', 'walk.equal'],
      ['        parent = cur', 'walk.move'],
      ['        if key < cur.key:', 'walk.left'],
      ['            cur = cur.left', 'walk.left'],
      ['        else:', 'walk.right'],
      ['            cur = cur.right', 'walk.right'],
      ['    # The walk ends at the only place where the key may go'],
      [`    if parent is None or parent.key != parent_key or key ${wrong} parent_key:`, 'ins.check'],
      ['        return "invalid place"', 'ins.invalid'],
      ['    node = Node(key)', 'ins.create'],
      [`    parent.${side} = node`, 'ins.link'],
      ['    self.count += 1', 'ins.count'],
      ['    return "inserted"', 'ins.done'],
    ],
  };
};

const insertRoot = {
  cpp: [
    ['string insertRoot(int key) {'],
    ['    vector<Node*> path;  // from the root down', 'walk.init'],
    ['    Node* cur = root;', 'walk.init'],
    ['    while (cur != nullptr) {', 'walk.loop'],
    ['        if (key == cur->key) return "duplicate";', 'walk.equal'],
    ['        path.push_back(cur);', 'walk.move'],
    ['        if (key < cur->key) cur = cur->left;', 'walk.left'],
    ['        else cur = cur->right;', 'walk.right'],
    ['    }'],
    ['    Node* node = new Node(key);', 'ins.create'],
    ['    if (path.empty()) root = node;', 'ins.first'],
    ['    else if (key < path.back()->key) path.back()->left = node;', 'ins.linkLeft'],
    ['    else path.back()->right = node;', 'ins.linkRight'],
    ['    count++;', 'ins.count'],
    ['    // Rotate the new node up, one level at a time'],
    ['    while (!path.empty()) {', 'rot.loop'],
    ['        Node* parent = path.back();', 'rot.parent'],
    ['        path.pop_back();', 'rot.parent'],
    ['        if (parent->left == node) {  // rotate right', 'rot.isLeft'],
    ['            parent->left = node->right;', 'rot.right1'],
    ['            node->right = parent;', 'rot.right2'],
    ['        } else {  // rotate left', 'rot.isRight'],
    ['            parent->right = node->left;', 'rot.left1'],
    ['            node->left = parent;', 'rot.left2'],
    ['        }'],
    ['        if (path.empty()) root = node;', 'rot.root'],
    ['        else if (path.back()->left == parent) path.back()->left = node;', 'rot.upLeft'],
    ['        else path.back()->right = node;', 'rot.upRight'],
    ['    }'],
    ['    return "inserted";', 'ins.done'],
    ['}'],
  ],
  python: [
    ['def insert_root(self, key):'],
    ['    path = []  # from the root down', 'walk.init'],
    ['    cur = self.root', 'walk.init'],
    ['    while cur is not None:', 'walk.loop'],
    ['        if key == cur.key:', 'walk.equal'],
    ['            return "duplicate"', 'walk.equal'],
    ['        path.append(cur)', 'walk.move'],
    ['        if key < cur.key:', 'walk.left'],
    ['            cur = cur.left', 'walk.left'],
    ['        else:', 'walk.right'],
    ['            cur = cur.right', 'walk.right'],
    ['    node = Node(key)', 'ins.create'],
    ['    if not path:'],
    ['        self.root = node', 'ins.first'],
    ['    elif key < path[-1].key:'],
    ['        path[-1].left = node', 'ins.linkLeft'],
    ['    else:'],
    ['        path[-1].right = node', 'ins.linkRight'],
    ['    self.count += 1', 'ins.count'],
    ['    # Rotate the new node up, one level at a time'],
    ['    while path:', 'rot.loop'],
    ['        parent = path.pop()', 'rot.parent'],
    ['        if parent.left is node:  # rotate right', 'rot.isLeft'],
    ['            parent.left = node.right', 'rot.right1'],
    ['            node.right = parent', 'rot.right2'],
    ['        else:  # rotate left', 'rot.isRight'],
    ['            parent.right = node.left', 'rot.left1'],
    ['            node.left = parent', 'rot.left2'],
    ['        if not path:'],
    ['            self.root = node', 'rot.root'],
    ['        elif path[-1].left is parent:'],
    ['            path[-1].left = node', 'rot.upLeft'],
    ['        else:'],
    ['            path[-1].right = node', 'rot.upRight'],
    ['    return "inserted"', 'ins.done'],
  ],
};

export const REPLACEMENT = { successor: { name: 'succ', side: 'right', toward: 'left' }, predecessor: { name: 'pred', side: 'left', toward: 'right' } };
export const indent = (rows) => rows.map(([text, keys]) => [text && `    ${text}`, keys]);

/*
 * The deletions. With `tracked`, as the AVL tree needs it, all ancestors of the unlinked node are
 * kept in `path`, and retrace(path) checks them at the end.
 */
export function erasers(tracked) {
  const when = (row) => (tracked ? [row] : []);

  /* Finding the node to delete, with or without its parent. */
  const locate = (withParent) => ({
    cpp: [
      ...when(['    vector<Node*> path;  // the ancestors, from the root down', 'loc.init']),
      ...(withParent ? [['    Node* parent = nullptr;', 'loc.init']] : []),
      ['    Node* cur = root;', 'loc.init'],
      ['    while (cur != nullptr && key != cur->key) {', 'loc.loop'],
      ...(withParent ? [['        parent = cur;', 'loc.move']] : []),
      ...when(['        path.push_back(cur);', 'loc.move']),
      ['        if (key < cur->key) cur = cur->left;', 'loc.left'],
      ['        else cur = cur->right;', 'loc.right'],
      ['    }'],
      ['    if (cur == nullptr) return "not found";', 'loc.absent'],
    ],
    python: [
      ...when(['    path = []  # the ancestors, from the root down', 'loc.init']),
      ...(withParent ? [['    parent = None', 'loc.init']] : []),
      ['    cur = self.root', 'loc.init'],
      ['    while cur is not None and key != cur.key:', 'loc.loop'],
      ...(withParent ? [['        parent = cur', 'loc.move']] : []),
      ...when(['        path.append(cur)', 'loc.move']),
      ['        if key < cur.key:', 'loc.left'],
      ['            cur = cur.left', 'loc.left'],
      ['        else:', 'loc.right'],
      ['            cur = cur.right', 'loc.right'],
      ['    if cur is None:', 'loc.absent'],
      ['        return "not found"', 'loc.absent'],
    ],
  });

  /* The pointer to cur, in its parent or the root, gets a new target. */
  const relink = (cppTarget, pythonTarget) => ({
    cpp: [
      [`    if (parent == nullptr) root = ${cppTarget};`, 'del.root'],
      [`    else if (parent->left == cur) parent->left = ${cppTarget};`, 'del.left'],
      [`    else parent->right = ${cppTarget};`, 'del.right'],
    ],
    python: [
      ['    if parent is None:'],
      [`        self.root = ${pythonTarget}`, 'del.root'],
      ['    elif parent.left is cur:'],
      [`        parent.left = ${pythonTarget}`, 'del.left'],
      ['    else:'],
      [`        parent.right = ${pythonTarget}`, 'del.right'],
    ],
  });

  const END = {
    cpp: (name) => [[`    delete ${name};`, 'del.free'], ['    count--;', 'del.count'], ...when(['    retrace(path);', 'del.retrace']), ['    return "deleted";', 'del.done'], ['}']],
    python: (name) => [[`    del ${name}  # nothing points to the node any more`, 'del.free'], ['    self.count -= 1', 'del.count'], ...when(['    self.retrace(path)', 'del.retrace']), ['    return "deleted"', 'del.done']],
  };

  /* Replaces the key of cur, a node with two children, by its inorder neighbour, and unlinks that one. */
  const replace = (kind) => {
    const { name, side, toward } = REPLACEMENT[kind];
    return {
      cpp: [
        ['    Node* above = cur;', 'rep.init'],
        ...when(['    path.push_back(cur);', 'rep.init']),
        [`    Node* ${name} = cur->${side};`, 'rep.init'],
        [`    while (${name}->${toward} != nullptr) {`, 'rep.loop'],
        [`        above = ${name};`, 'rep.move'],
        ...when([`        path.push_back(${name});`, 'rep.move']),
        [`        ${name} = ${name}->${toward};`, 'rep.move'],
        ['    }'],
        [`    cur->key = ${name}->key;`, 'rep.copy'],
        [`    if (above == cur) above->${side} = ${name}->${side};`, 'rep.near'],
        [`    else above->${toward} = ${name}->${side};`, 'rep.far'],
      ],
      python: [
        ['    above = cur', 'rep.init'],
        ...when(['    path.append(cur)', 'rep.init']),
        [`    ${name} = cur.${side}`, 'rep.init'],
        [`    while ${name}.${toward} is not None:`, 'rep.loop'],
        [`        above = ${name}`, 'rep.move'],
        ...when([`        path.append(${name})`, 'rep.move']),
        [`        ${name} = ${name}.${toward}`, 'rep.move'],
        [`    cur.key = ${name}.key`, 'rep.copy'],
        ['    if above is cur:'],
        [`        above.${side} = ${name}.${side}`, 'rep.near'],
        ['    else:'],
        [`        above.${toward} = ${name}.${side}`, 'rep.far'],
      ],
    };
  };

  const eraseLeaf = {
    cpp: [
      ['string eraseLeaf(int key) {'],
      ...locate(true).cpp,
      ['    if (cur->left != nullptr || cur->right != nullptr) return "not a leaf";', 'del.case'],
      ...relink('nullptr', 'None').cpp,
      ...END.cpp('cur'),
    ],
    python: [
      ['def erase_leaf(self, key):'],
      ...locate(true).python,
      ['    if cur.left is not None or cur.right is not None:', 'del.case'],
      ['        return "not a leaf"', 'del.case'],
      ...relink('nullptr', 'None').python,
      ...END.python('cur'),
    ],
  };

  const eraseOneChild = {
    cpp: [
      ['string eraseOneChild(int key) {'],
      ...locate(true).cpp,
      ['    if ((cur->left == nullptr) == (cur->right == nullptr)) return "not one child";', 'del.case'],
      ['    Node* child = cur->left != nullptr ? cur->left : cur->right;', 'del.child'],
      ...relink('child', 'child').cpp,
      ...END.cpp('cur'),
    ],
    python: [
      ['def erase_one_child(self, key):'],
      ...locate(true).python,
      ['    if (cur.left is None) == (cur.right is None):', 'del.case'],
      ['        return "not one child"', 'del.case'],
      ['    child = cur.left if cur.left is not None else cur.right', 'del.child'],
      ...relink('child', 'child').python,
      ...END.python('cur'),
    ],
  };

  const eraseTwoChildren = (kind) => ({
    cpp: [
      ['string eraseTwoChildren(int key) {'],
      ...locate(false).cpp,
      ['    if (cur->left == nullptr || cur->right == nullptr) return "not two children";', 'del.case'],
      ...replace(kind).cpp,
      ...END.cpp(REPLACEMENT[kind].name),
    ],
    python: [
      ['def erase_two_children(self, key):'],
      ...locate(false).python,
      ['    if cur.left is None or cur.right is None:', 'del.case'],
      ['        return "not two children"', 'del.case'],
      ...replace(kind).python,
      ...END.python(REPLACEMENT[kind].name),
    ],
  });

  const eraseRoot = (kind) => ({
    cpp: [
      ['string eraseRoot() {'],
      ['    if (root == nullptr) return "empty tree";', 'root.empty'],
      ...when(['    vector<Node*> path;  // the ancestors of the unlinked node', 'root.take']),
      ['    Node* cur = root;', 'root.take'],
      ['    if (cur->left == nullptr || cur->right == nullptr) {  // at most one child', 'root.case'],
      ['        root = cur->left != nullptr ? cur->left : cur->right;', 'del.root'],
      ['        delete cur;', 'root.free'],
      ['    } else {', 'root.two'],
      ...indent(replace(kind).cpp),
      [`        delete ${REPLACEMENT[kind].name};`, 'del.free'],
      ['    }'],
      ['    count--;', 'del.count'],
      ...when(['    retrace(path);', 'del.retrace']),
      ['    return "deleted";', 'del.done'],
      ['}'],
    ],
    python: [
      ['def erase_root(self):'],
      ['    if self.root is None:', 'root.empty'],
      ['        return "empty tree"', 'root.empty'],
      ...when(['    path = []  # the ancestors of the unlinked node', 'root.take']),
      ['    cur = self.root', 'root.take'],
      ['    if cur.left is None or cur.right is None:  # at most one child', 'root.case'],
      ['        self.root = cur.left if cur.left is not None else cur.right', 'del.root'],
      ['        del cur  # nothing points to the node any more', 'root.free'],
      ['    else:', 'root.two'],
      ...indent(replace(kind).python),
      [`        del ${REPLACEMENT[kind].name}  # nothing points to the node any more`, 'del.free'],
      ['    self.count -= 1', 'del.count'],
      ...when(['    self.retrace(path)', 'del.retrace']),
      ['    return "deleted"', 'del.done'],
    ],
  });

  return {
    parts: { locate, relink, replace },
    members: {
      eraseLeaf, eraseOneChild,
      eraseTwoChildrenSuccessor: eraseTwoChildren('successor'),
      eraseTwoChildrenPredecessor: eraseTwoChildren('predecessor'),
      eraseRootSuccessor: eraseRoot('successor'),
      eraseRootPredecessor: eraseRoot('predecessor'),
    },
  };
}

/* name of a member -> its rows, in both languages */
export const MEMBERS = {
  insert, print, levelOrder, find, insertFirst, insertRoot,
  inorder: recursive('inorder', ['left', 'visit', 'right']),
  preorder: recursive('preorder', ['visit', 'left', 'right']),
  postorder: recursive('postorder', ['left', 'right', 'visit']),
  reverseInorder: recursive('reverseInorder', ['right', 'visit', 'left']),
  findMin: extreme('findMin', 'left'),
  findMax: extreme('findMax', 'right'),
  insertLeft: insertChild('left'),
  insertRight: insertChild('right'),
  ...erasers(false).members,
};
