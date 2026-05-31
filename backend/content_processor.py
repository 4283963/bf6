import re
import random
from typing import Dict, List, Optional
from collections import Counter


DOMAIN_KEYWORDS = {
    "科技": ["人工智能", "AI", "机器学习", "深度学习", "大数据", "云计算", "互联网", "程序", "代码", "技术",
             "产品", "用户", "数据", "算法", "模型", "效率", "创新", "数字化", "转型",
             "工具", "软件", "系统", "开发", "程序员", "工程师"],
    "生活": ["生活", "日常", "分享", "记录", "开心", "美好", "幸福", "感悟", "时光", "点滴",
             "美食", "旅行", "摄影", "读书", "健身", "健康", "养生", "家庭", "朋友"],
    "职场": ["工作", "职场", "成长", "进步", "努力", "奋斗", "目标", "规划", "职业", "事业",
             "团队", "管理", "沟通", "效率", "成长", "晋升", "薪资", "面试", "跳槽"],
    "教育": ["学习", "知识", "教育", "学生", "考试", "复习", "方法", "技巧", "经验", "分享",
             "成长", "读书", "研究", "专业", "技能", "提升", "进步"],
    "财经": ["投资", "理财", "股票", "基金", "经济", "市场", "商业", "创业", "赚钱", "副业",
             "财富", "资产", "风险", "趋势", "行业"],
    "情感": ["情感", "爱情", "感情", "关系", "心理", "情绪", "成长", "治愈", "温暖", "陪伴",
             "理解", "包容", "成长"],
    "娱乐": ["娱乐", "明星", "影视", "电影", "音乐", "综艺", "游戏", "追剧", "八卦", "分享",
             "推荐", "测评"],
}


SUMMARY_TEMPLATES = [
    "总的来说，{topic}这件事真的让我收获挺多的。以前可能没太注意这些细节，现在亲身体验过才发现门道还挺深的。希望我的这些分享能给正在{action}的朋友们一点参考吧。毕竟大家如果觉得有用的话，别忘了{action2}哦~",
    "说实话，在{topic}这件事上，我也是慢慢摸索过来的。中间也踩过不少坑，也走了不少弯路。今天把这些经验整理出来，就是希望能帮到同样在{action}的朋友们。要是你也有类似的经历，欢迎在评论区一起交流呀！",
    "最后再啰嗦两句哈，{topic}真的不是一件容易的事。但只要用心去做，慢慢都会好起来的。希望我的这点小经验，能给你带来一点点帮助就够了。别忘了给我点个赞支持一下，咱们下期再见啦！",
    "好啦，关于{topic}的分享就到这里啦。其实吧，我觉得每个人都有自己的心得体会，我的这些也只是给大家做个参考。如果你觉得有什么想法，欢迎留言一起讨论。最后祝大家都能顺顺利利的，加油！",
    "讲了这么多，其实{topic}最关键的还是要自己亲自去试试。别人说再多，不如自己走一遍。希望我的分享能给你一些启发。如果你也有什么好方法，记得也分享给我呀~",
]

ENDING_PHRASES = [
    "希望这些内容能对你有帮助~",
    "感谢你看到最后！",
    "码字不易，觉得有用点个赞呗~",
    "咱们一起加油呀！",
    "喜欢的话别忘了收藏起来慢慢看！",
    "有什么想法欢迎评论区聊聊~",
    "感谢支持！",
]


def count_chinese_words(text: str) -> int:
    if not text:
        return 0
    chinese_chars = re.findall(r'[\u4e00-\u9fff]', text)
    return len(chinese_chars)


def extract_keywords(text: str, top_n: int = 10) -> List[str]:
    text = text.strip()
    if not text:
        return []

    words = []
    
    stopwords = {'的', '了', '是', '在', '我', '你', '有', '和', '就', '都', '这', '那', '也', '还',
                 '要', '会', '能', '可以', '就是', '还是', '因为', '所以', '但是', '如果', '然后',
                 '一个', '一下', '什么', '怎么', '这样', '那样', '非常', '很', '太', '更', '最',
                 '我们', '他们', '大家', '自己', '这个', '那个', '这些', '那些', '时候', '现在',
                 '今天', '昨天', '明天', '以后', '以前', '一直', '已经', '正在',
                 '觉得', '感觉', '知道', '明白', '理解', '看到', '听说', '想到', '认为',
                 '啊', '呀', '吧', '呢', '吗', '啦', '哦', '嗯', '哈哈', '嘻嘻'}
    
    sentences = re.split(r'[。！？!?\s]+', text)
    for sentence in sentences:
        for length in [4, 3, 2]:
            for i in range(len(sentence) - length + 1):
                word = sentence[i:i + length]
                if word not in stopwords and len(word) >= 2:
                    words.append(word)
    
    word_counts = Counter(words)
    
    domain_hits = []
    for domain, keywords in DOMAIN_KEYWORDS.items():
        for kw in keywords:
            if kw in text:
                domain_hits.append(kw)
    
    common_words = [w for w, _ in word_counts.most_common(top_n * 2)]
    
    combined = list(dict.fromkeys(domain_hits + common_words))
    
    return combined[:top_n]


def generate_summary(title: str, content: str, keywords: List[str]) -> str:
    topic = title if len(title) < 15 else (title[:12] + "...")
    if topic.endswith("...") and len(topic) == 3:
        topic = "今天分享的内容"
    
    action_candidates = ["做这件事", "尝试", "学习", "了解", "努力", "坚持"]
    action = random.choice(action_candidates)
    action2_candidates = ["点赞收藏", "关注我", "分享给朋友", "留言交流"]
    action2 = random.choice(action2_candidates)
    
    template = random.choice(SUMMARY_TEMPLATES)
    
    summary = template.format(
        topic=topic,
        action=action,
        action2=action2
    )
    
    if keywords:
        kws = keywords[:3]
        kw_text = "、".join(kws)
        summary += f" 另外呢，关于{kw_text}这些方面，后续我也会继续分享更多心得的。"
    
    ending = random.choice(ENDING_PHRASES)
    summary += f"\n\n{ending}"
    
    return summary


def pad_content(content: str, target_words: int, title: str = "") -> Dict:
    original_word_count = count_chinese_words(content)
    needs_padded = False
    added_text = ""
    final_content = content
    all_keywords = extract_keywords(content + " " + title, top_n=10)
    
    if original_word_count < target_words:
        needs_padded = True
        deficit = target_words - original_word_count
        
        summary = generate_summary(title, content, all_keywords)
        
        while count_chinese_words(summary) < deficit:
            more_content = "\n\n另外，我还想多说几句。其实吧，生活中很多事情都是这样，慢慢来，比较快。不用着急，一步一个脚印，总会到达想去的地方。每个人的节奏不一样，适合自己的才是最好的。"
            summary += more_content
        
        added_text = summary
        final_content = content + "\n\n" + summary
    
    return {
        "original_word_count": original_word_count,
        "target_word_count": target_words,
        "final_word_count": count_chinese_words(final_content),
        "needs_padded": needs_padded,
        "added_text": added_text,
        "final_content": final_content,
    }


def select_categories(keywords: List[str], min_count: int, max_count: int) -> List[str]:
    if not keywords:
        keywords = []
    
    selected = keywords[:max_count]
    
    if len(selected) < min_count:
        fallback = ["生活分享", "知识分享", "干货", "经验", "日常",
                    "生活记录", "实用", "成长"]
        for fb in fallback:
            if len(selected) >= min_count:
                break
            if fb not in selected:
                selected.append(fb)
    
    return selected[:max_count]


def process_for_platform(
    platform_config: Dict,
    title: str,
    content: str,
    existing_tags: Optional[List[str]] = None
) -> Dict:
    min_words = platform_config.get("min_words", 0)
    min_categories = platform_config.get("min_categories", 0)
    max_categories = platform_config.get("max_categories", 5)
    tag_prefix = platform_config.get("tag_prefix", "")
    
    all_text = title + "\n" + content
    keywords = extract_keywords(all_text, top_n=max_categories + 5)
    
    if existing_tags:
        keywords = list(dict.fromkeys(existing_tags + keywords))
    
    pad_result = pad_content(content, min_words, title)
    
    categories = select_categories(keywords, min_categories, max_categories)
    
    if tag_prefix:
        tags_with_prefix = [f"{tag_prefix}{tag}" for tag in categories]
    else:
        tags_with_prefix = categories
    
    return {
        "original_content": content,
        "processed_content": pad_result["final_content"],
        "original_word_count": pad_result["original_word_count"],
        "final_word_count": pad_result["final_word_count"],
        "needs_padded": pad_result["needs_padded"],
        "added_summary": pad_result["added_text"],
        "auto_keywords": keywords,
        "auto_categories": categories,
        "auto_tags": tags_with_prefix,
    }
