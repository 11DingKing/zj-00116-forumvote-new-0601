const db = require('./database');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

function initDemoData() {
  db.serialize(() => {
    db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
      if (row.count === 0) {
        const hashedAdmin = bcrypt.hashSync('admin123', 8);
        const hashedUser1 = bcrypt.hashSync('user123', 8);
        const hashedUser2 = bcrypt.hashSync('user456', 8);
        const hashedOp = bcrypt.hashSync('op123', 8);

        db.run(
          'INSERT INTO users (id, username, password, role, name, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [uuidv4(), 'admin', hashedAdmin, 'admin', '系统管理员', '13800138000', 'admin@forum.com']
        );
        db.run(
          'INSERT INTO users (id, username, password, role, name, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [uuidv4(), 'operator', hashedOp, 'operator', '运营专员', '13800138001', 'op@forum.com']
        );
        db.run(
          'INSERT INTO users (id, username, password, role, name, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [uuidv4(), 'zhangsan', hashedUser1, 'attendee', '张三', '13900139001', 'zhangsan@email.com']
        );
        db.run(
          'INSERT INTO users (id, username, password, role, name, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [uuidv4(), 'lisi', hashedUser2, 'attendee', '李四', '13900139002', 'lisi@email.com']
        );

        const forumId1 = uuidv4();
        const forumId2 = uuidv4();
        const forumId3 = uuidv4();
        const forumId4 = uuidv4();
        const forumId5 = uuidv4();

        db.run(
          `INSERT INTO forums (id, title, description, type, venue, start_time, end_time, capacity, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [forumId1, '主论坛：文物属于人民 服务人民', '遗产日主题论坛开幕式及主旨演讲', 'main',
           '主会场A', '2026-06-10 09:00:00', '2026-06-10 12:00:00', 500, 'active']
        );
        db.run(
          `INSERT INTO forums (id, title, description, type, venue, start_time, end_time, capacity, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [forumId2, '分论坛一：文物保护技术创新', '探讨现代科技在文物保护中的应用', 'sub',
           '分会场B1', '2026-06-10 14:00:00', '2026-06-10 17:00:00', 150, 'active']
        );
        db.run(
          `INSERT INTO forums (id, title, description, type, venue, start_time, end_time, capacity, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [forumId3, '分论坛二：博物馆数字化转型', '数字化展示与智慧博物馆建设', 'sub',
           '分会场B2', '2026-06-10 14:00:00', '2026-06-10 17:00:00', 120, 'active']
        );
        db.run(
          `INSERT INTO forums (id, title, description, type, venue, start_time, end_time, capacity, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [forumId4, '分论坛三：文化遗产活化利用', '文创产品开发与文旅融合', 'sub',
           '分会场C1', '2026-06-11 09:00:00', '2026-06-11 12:00:00', 100, 'active']
        );
        db.run(
          `INSERT INTO forums (id, title, description, type, venue, start_time, end_time, capacity, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [forumId5, '分论坛四：青少年与文化遗产', '文化遗产教育与传承', 'sub',
           '分会场C2', '2026-06-11 09:00:00', '2026-06-11 12:00:00', 80, 'active']
        );

        db.run(
          `INSERT INTO speakers (id, forum_id, name, title, topic, organization)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [uuidv4(), forumId1, '王教授', '博士生导师', '文化遗产保护的国家战略', '北京大学考古文博学院']
        );
        db.run(
          `INSERT INTO speakers (id, forum_id, name, title, topic, organization)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [uuidv4(), forumId1, '李馆长', '故宫博物院副院长', '让文物活起来的实践与探索', '故宫博物院']
        );
        db.run(
          `INSERT INTO speakers (id, forum_id, name, title, topic, organization)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [uuidv4(), forumId2, '陈博士', '研究员', 'AI技术在文物修复中的应用', '国家文物局科技司']
        );
        db.run(
          `INSERT INTO speakers (id, forum_id, name, title, topic, organization)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [uuidv4(), forumId3, '赵总监', '数字博物馆总监', 'VR/AR在博物馆展示中的创新', '国家博物馆']
        );
        db.run(
          `INSERT INTO speakers (id, forum_id, name, title, topic, organization)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [uuidv4(), forumId4, '孙院长', '文创产业研究院院长', 'IP赋能与文创产业发展', '清华大学美术学院']
        );
        db.run(
          `INSERT INTO speakers (id, forum_id, name, title, topic, organization)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [uuidv4(), forumId5, '周老师', '特级教师', '中小学文化遗产教育课程设计', '北京四中']
        );

        console.log('演示数据初始化完成！');
        console.log('管理员账号: admin / admin123');
        console.log('运营账号: operator / op123');
        console.log('参会者账号: zhangsan / user123, lisi / user456');
      }
    });
  });
}

module.exports = initDemoData;
